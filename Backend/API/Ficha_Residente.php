<?php

require_once __DIR__ . '/Bootstrap.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        responder(
            405,
            false,
            'Método não permitido.'
        );
    }

    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;

    if ($id < 1) {
        responder(
            400,
            false,
            'Residente inválido.'
        );
    }


    $conexao = (new Database())->conectar();
    $inst = instituicao_atual($conexao);

    $q = $conexao->prepare(
        'SELECT
            R.*,
            TIMESTAMPDIFF(
                YEAR,
                R.data_nascimento,
                CURDATE()
            ) AS idade
        FROM Residente R
        WHERE R.id_residente = ?
            AND R.id_instituicao = ?
        LIMIT 1'
    );

    $q->execute(
        array(
            $id,
            $inst
        )
    );

    $residente = $q->fetch();

    if (!$residente) {
        responder(
            404,
            false,
            'Residente não encontrado.'
        );
    }

    $residente['cpf_formatado'] = cpf_formatado($residente['cpf']);


    function um($c, $sql, $id)
    {
        $q = $c->prepare($sql);

        $q->execute(
            array(
                $id
            )
        );

        $r = $q->fetch();

        return $r ? $r : null;
    }


    function muitos($c, $sql, $id)
    {
        $q = $c->prepare($sql);

        $q->execute(
            array(
                $id
            )
        );

        return $q->fetchAll();
    }


    $endereco = um(
        $conexao,
        'SELECT *
        FROM Endereco_Residente
        WHERE id_residente = ?',
        $id
    );

    $saude = um(
        $conexao,
        'SELECT *
        FROM Informacao_Saude
        WHERE id_residente = ?',
        $id
    );

    $medidas = muitos(
        $conexao,
        'SELECT *
        FROM Medida_Antropometrica
        WHERE id_residente = ?
        ORDER BY data_medicao DESC',
        $id
    );

    $alergias = muitos(
        $conexao,
        'SELECT *
        FROM Alergia_Residente
        WHERE id_residente = ?
        ORDER BY nome_alergeno',
        $id
    );

    $condicoes = muitos(
        $conexao,
        'SELECT *
        FROM Condicao_Saude_Residente
        WHERE id_residente = ?
        ORDER BY status, nome_condicao',
        $id
    );

    $contatos = muitos(
        $conexao,
        'SELECT
            C.*,
            RC.grau_parentesco,
            RC.responsavel_legal,
            RC.contato_emergencia,
            RC.contato_principal
        FROM Residente_Contato RC
        JOIN Contato_Residente C
            ON C.id_contato = RC.id_contato
        WHERE RC.id_residente = ?
        ORDER BY
            RC.contato_principal DESC,
            C.nome_completo',
        $id
    );

    $medicamentos = muitos(
        $conexao,
        'SELECT
            MR.*,
            M.nome_medicamento,
            M.concentracao,
            M.apresentacao
        FROM Medicamento_Residente MR
        JOIN Medicamento M
            ON M.id_medicamento = MR.id_medicamento
        WHERE MR.id_residente = ?
        ORDER BY
            MR.situacao,
            M.nome_medicamento',
        $id
    );

    $registros = muitos(
        $conexao,
        'SELECT
            RC.*,
            TR.nome_tipo,
            U.nome_completo AS nome_usuario
        FROM Registro_Cuidado RC
        JOIN Tipo_Registro TR
            ON TR.id_tipo_registro = RC.id_tipo_registro
        JOIN Usuario U
            ON U.id_usuario = RC.id_usuario
        WHERE RC.id_residente = ?
        ORDER BY RC.data_hora_registro DESC
        LIMIT 100',
        $id
    );

    $documentos = muitos(
        $conexao,
        'SELECT
            D.*,
            TD.nome_tipo
        FROM Documento D
        JOIN Tipo_Documento TD
            ON TD.id_tipo_documento = D.id_tipo_documento
        WHERE D.id_residente = ?
            AND D.status = "Ativo"
        ORDER BY D.data_upload DESC',
        $id
    );


    responder(
        200,
        true,
        'Ficha carregada.',
        array(
            'residente' => $residente,
            'endereco' => $endereco,
            'saude' => $saude,
            'medidas' => $medidas,
            'alergias' => $alergias,
            'condicoes' => $condicoes,
            'contatos' => $contatos,
            'medicamentos' => $medicamentos,
            'registros' => $registros,
            'documentos' => $documentos
        )
    );
} catch (Exception $e) {
    error_log(
        'Ficha residente: ' . $e->getMessage()
    );

    responder(
        500,
        false,
        'Não foi possível carregar a ficha do residente.'
    );
}