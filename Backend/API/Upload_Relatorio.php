<?php

require_once __DIR__ . '/Bootstrap.php';


const TAMANHO_MAXIMO_ARQUIVO = 5242880;


try {

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {

        responder(
            405,
            false,
            'Método não permitido.'
        );

    }


    $conexao =
        (new Database())->conectar();


    $id_instituicao =
        instituicao_atual($conexao);


    /*
     * UTILIZA O USUÁRIO AUTENTICADO
     */

    $id_usuario = !empty($_SESSION['usuario_id'])
        ? (int) $_SESSION['usuario_id']
        : 0;


    /*
     * ENQUANTO A SESSÃO NÃO ESTIVER DISPONÍVEL,
     * UTILIZA O PRIMEIRO USUÁRIO ATIVO DA INSTITUIÇÃO.
     */

    if ($id_usuario < 1) {

        $consulta_usuario =
            $conexao->prepare(
                'SELECT
                    id_usuario
                FROM Usuario
                WHERE id_instituicao = ?
                    AND status = 1
                ORDER BY id_usuario
                LIMIT 1'
            );


        $consulta_usuario->execute(
            array(
                $id_instituicao
            )
        );


        $usuario =
            $consulta_usuario->fetch();


        if (!$usuario) {

            responder(
                409,
                false,
                'Nenhum usuário ativo foi encontrado para registrar o upload.'
            );

        }


        $id_usuario =
            (int) $usuario['id_usuario'];

    }


    /*
     * TIPO DE RELATÓRIO
     */

    $id_tipo_relatorio =
        isset($_POST['idTipoRelatorio'])
            ? (int) $_POST['idTipoRelatorio']
            : 0;


    if ($id_tipo_relatorio < 1) {

        responder(
            422,
            false,
            'Selecione o tipo do documento.'
        );

    }


    /*
     * ARQUIVO
     */

    if (!isset($_FILES['arquivo'])) {

        responder(
            422,
            false,
            'Selecione um arquivo para enviar.'
        );

    }


    $arquivo =
        $_FILES['arquivo'];


    if ($arquivo['error'] !== UPLOAD_ERR_OK) {

        responder(
            422,
            false,
            'O arquivo não pôde ser recebido pelo servidor.'
        );

    }


    if ($arquivo['size'] <= 0) {

        responder(
            422,
            false,
            'O arquivo enviado está vazio.'
        );

    }


    if ($arquivo['size'] > TAMANHO_MAXIMO_ARQUIVO) {

        responder(
            413,
            false,
            'O arquivo deve possuir no máximo 5 MB.'
        );

    }


    /*
     * CONFIRMA O TIPO SELECIONADO
     */

    $consulta_tipo =
        $conexao->prepare(
            'SELECT
                id_tipo_relatorio
            FROM Tipo_Relatorio
            WHERE id_tipo_relatorio = ?
                AND status = 1
            LIMIT 1'
        );


    $consulta_tipo->execute(
        array(
            $id_tipo_relatorio
        )
    );


    if (!$consulta_tipo->fetch()) {

        responder(
            422,
            false,
            'O tipo de documento selecionado é inválido.'
        );

    }


    /*
     * VALIDAÇÃO DO FORMATO REAL DO ARQUIVO
     */

    $finfo =
        new finfo(FILEINFO_MIME_TYPE);


    $tipo_mime =
        $finfo->file(
            $arquivo['tmp_name']
        );


    $tipos_permitidos = array(

        'application/pdf' =>
            'pdf',

        'image/jpeg' =>
            'jpg',

        'image/png' =>
            'png'

    );


    if (!isset($tipos_permitidos[$tipo_mime])) {

        responder(
            415,
            false,
            'Formato não permitido. Envie PDF, JPG, JPEG ou PNG.'
        );

    }


    $extensao =
        $tipos_permitidos[$tipo_mime];


    /*
     * NOME DO ARQUIVO
     */

    $nome_original =
        basename(
            $arquivo['name']
        );


    $nome_base =
        pathinfo(
            $nome_original,
            PATHINFO_FILENAME
        );


    $nome_base =
        preg_replace(
            '/[^A-Za-z0-9_-]+/',
            '_',
            $nome_base
        );


    $nome_base =
        trim(
            $nome_base,
            '_'
        );


    if ($nome_base === '') {

        $nome_base =
            'documento';

    }


    /*
     * NOME INTERNO ALEATÓRIO
     */

    $nome_servidor =
        date('Ymd_His') .
        '_' .
        bin2hex(
            random_bytes(8)
        ) .
        '.' .
        $extensao;


    /*
     * PASTA DE UPLOAD
     */

    $diretorio_upload =
        dirname(__DIR__, 2) .
        '/Uploads/Relatorios';


    if (!is_dir($diretorio_upload)) {

        if (
            !mkdir(
                $diretorio_upload,
                0755,
                true
            )
        ) {

            responder(
                500,
                false,
                'Não foi possível preparar a pasta de documentos.'
            );

        }

    }


    $destino =
        $diretorio_upload .
        '/' .
        $nome_servidor;


    /*
     * MOVE O ARQUIVO
     */

    if (
        !move_uploaded_file(
            $arquivo['tmp_name'],
            $destino
        )
    ) {

        responder(
            500,
            false,
            'Não foi possível armazenar o arquivo enviado.'
        );

    }


    $caminho_publico =
        '/Uploads/Relatorios/' .
        $nome_servidor;


    $nome_registro =
        $nome_base .
        '.' .
        $extensao;


    /*
     * REGISTRA NO BANCO
     */

    try {

        $inserir =
            $conexao->prepare(
                'INSERT INTO Relatorio_Gerado (
                    id_instituicao,
                    id_tipo_relatorio,
                    id_usuario,
                    nome_arquivo,
                    caminho_arquivo,
                    formato,
                    data_geracao,
                    status
                ) VALUES (
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    CURRENT_TIMESTAMP,
                    "Disponivel"
                )'
            );


        $inserir->execute(
            array(
                $id_instituicao,
                $id_tipo_relatorio,
                $id_usuario,
                $nome_registro,
                $caminho_publico,
                strtoupper($extensao)
            )
        );

    } catch (Throwable $erro_banco) {

        /*
         * SE O BANCO FALHAR,
         * REMOVE O ARQUIVO FÍSICO.
         */

        if (file_exists($destino)) {

            unlink($destino);

        }


        throw $erro_banco;

    }


    responder(
        201,
        true,
        'Documento enviado com sucesso.',
        array(

            'nome_arquivo' =>
                $nome_registro,

            'caminho_arquivo' =>
                $caminho_publico

        )
    );


} catch (Throwable $erro) {

    error_log(
        'Upload de relatório: ' .
        $erro->getMessage()
    );


    responder(
        500,
        false,
        'Não foi possível concluir o upload do documento.'
    );

}