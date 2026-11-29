<?php

require_once __DIR__ . '/Bootstrap.php';

try {
    $conexao = (new Database())->conectar();
    $idInstituicao = instituicao_atual($conexao);


    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $sql = 'SELECT
                    R.id_residente,
                    R.numero_prontuario,
                    R.nome_completo,
                    R.cpf,
                    R.data_nascimento,
                    R.data_entrada,
                    R.sexo,
                    R.status,
                    TIMESTAMPDIFF(
                        YEAR,
                        R.data_nascimento,
                        CURDATE()
                    ) AS idade,
                    C.nome_completo AS contato_principal,
                    C.telefone_principal
                FROM Residente R
                LEFT JOIN Residente_Contato RC
                    ON RC.id_residente = R.id_residente
                    AND RC.contato_principal = 1
                LEFT JOIN Contato_Residente C
                    ON C.id_contato = RC.id_contato
                WHERE R.id_instituicao = :instituicao';

        $params = array(
            ':instituicao' => $idInstituicao
        );

        $busca = isset($_GET['busca'])
            ? trim($_GET['busca'])
            : '';

        $sexo = isset($_GET['sexo'])
            ? trim($_GET['sexo'])
            : '';

        $faixa = isset($_GET['faixa'])
            ? trim($_GET['faixa'])
            : '';

        $status = isset($_GET['status'])
            ? trim($_GET['status'])
            : '';


        if ($busca !== '') {
            $sql .= ' AND (
                R.nome_completo LIKE :busca
                OR R.cpf LIKE :busca
                OR R.numero_prontuario LIKE :busca
            )';

            $params[':busca'] = '%' . preg_replace(
                '/[^0-9A-Za-zÀ-ÿ .-]/u',
                '',
                $busca
            ) . '%';
        }

        if ($sexo !== '') {
            $sql .= ' AND R.sexo = :sexo';

            $params[':sexo'] = $sexo;
        }

        if ($status !== '') {
            $sql .= ' AND R.status = :status';

            $params[':status'] = $status;
        }

        if ($faixa === '0-59') {
            $sql .= ' AND TIMESTAMPDIFF(
                YEAR,
                R.data_nascimento,
                CURDATE()
            ) < 60';
        }

        if ($faixa === '60-69') {
            $sql .= ' AND TIMESTAMPDIFF(
                YEAR,
                R.data_nascimento,
                CURDATE()
            ) BETWEEN 60 AND 69';
        }

        if ($faixa === '70-79') {
            $sql .= ' AND TIMESTAMPDIFF(
                YEAR,
                R.data_nascimento,
                CURDATE()
            ) BETWEEN 70 AND 79';
        }

        if ($faixa === '80+') {
            $sql .= ' AND TIMESTAMPDIFF(
                YEAR,
                R.data_nascimento,
                CURDATE()
            ) >= 80';
        }


        $sql .= ' ORDER BY R.nome_completo';


        $q = $conexao->prepare($sql);

        $q->execute($params);

        $residentes = $q->fetchAll();


        foreach ($residentes as &$r) {
            $r['cpf_formatado'] = cpf_formatado($r['cpf']);
        }


        responder(
            200,
            true,
            'Consulta realizada.',
            array(
                'residentes' => $residentes
            )
        );
    }


    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        responder(
            405,
            false,
            'Método não permitido.'
        );
    }


    $d = corpo_json();

    $nome = valor($d, 'nomeCompleto');
    $nasc = valor($d, 'dataNascimento');
    $entrada = valor($d, 'dataIngresso');


    if ($nome === '' || $nasc === '' || $entrada === '') {
        responder(
            422,
            false,
            'Nome, data de nascimento e data de ingresso são obrigatórios.'
        );
    }

    if ($nasc > date('Y-m-d') || $entrada > date('Y-m-d')) {
        responder(
            422,
            false,
            'As datas não podem estar no futuro.'
        );
    }


    $cpf = preg_replace(
        '/\D/',
        '',
        valor($d, 'cpf')
    );

    if ($cpf !== '' && strlen($cpf) !== 11) {
        responder(
            422,
            false,
            'O CPF deve conter 11 dígitos.'
        );
    }


    $end = isset($d['endereco']) && is_array($d['endereco'])
        ? $d['endereco']
        : array();

    $con = isset($d['contato']) && is_array($d['contato'])
        ? $d['contato']
        : array();


    $endIniciado = implode(
        '',
        array_map(
            'strval',
            $end
        )
    ) !== '';

    if (
        $endIniciado &&
        (
            valor($end, 'logradouro') === '' ||
            valor($end, 'cidade') === '' ||
            valor($end, 'estado') === ''
        )
    ) {
        responder(
            422,
            false,
            'Ao informar endereço, preencha logradouro, cidade e estado.'
        );
    }


    $conIniciado =
        valor($con, 'nomeCompleto') !== '' ||
        valor($con, 'grauParentesco') !== '' ||
        valor($con, 'telefone') !== '' ||
        valor($con, 'email') !== '';

    if (
        $conIniciado &&
        (
            valor($con, 'nomeCompleto') === '' ||
            valor($con, 'telefone') === ''
        )
    ) {
        responder(
            422,
            false,
            'Ao informar contato, preencha nome e telefone.'
        );
    }


    $conexao->beginTransaction();


    $prox = $conexao->prepare(
        'SELECT
            COALESCE(MAX(id_residente), 0) + 1 AS proximo
        FROM Residente
        WHERE id_instituicao = ?
        FOR UPDATE'
    );

    $prox->execute(
        array(
            $idInstituicao
        )
    );

    $numero = (int) $prox->fetch()['proximo'];

    $prontuario = 'KAI-' .
        date('Y') .
        '-' .
        str_pad(
            (string) $numero,
            6,
            '0',
            STR_PAD_LEFT
        );


    $insert = $conexao->prepare(
        'INSERT INTO Residente (
            id_instituicao,
            numero_prontuario,
            nome_completo,
            nome_social,
            data_nascimento,
            sexo,
            estado_civil,
            nacionalidade,
            naturalidade,
            cpf,
            rg,
            data_entrada,
            status,
            observacoes
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );

    $insert->execute(
        array(
            $idInstituicao,
            $prontuario,
            $nome,
            nulo(valor($d, 'nomeSocial')),
            $nasc,
            nulo(valor($d, 'sexo')),
            nulo(valor($d, 'estadoCivil')),
            nulo(valor($d, 'nacionalidade')),
            nulo(valor($d, 'naturalidade')),
            nulo($cpf),
            nulo(valor($d, 'rg')),
            $entrada,
            'Ativo',
            nulo(valor($d, 'observacoes'))
        )
    );

    $id = (int) $conexao->lastInsertId();


    if ($endIniciado) {
        $q = $conexao->prepare(
            'INSERT INTO Endereco_Residente (
                id_residente,
                cep,
                logradouro,
                numero,
                complemento,
                bairro,
                cidade,
                estado
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );

        $q->execute(
            array(
                $id,
                nulo(
                    preg_replace(
                        '/\D/',
                        '',
                        valor($end, 'cep')
                    )
                ),
                valor($end, 'logradouro'),
                nulo(valor($end, 'numero')),
                nulo(valor($end, 'complemento')),
                nulo(valor($end, 'bairro')),
                valor($end, 'cidade'),
                valor($end, 'estado')
            )
        );
    }


    if ($conIniciado) {
        $q = $conexao->prepare(
            'INSERT INTO Contato_Residente (
                nome_completo,
                email,
                telefone_principal
            )
            VALUES (?, ?, ?)'
        );

        $q->execute(
            array(
                valor($con, 'nomeCompleto'),
                nulo(valor($con, 'email')),
                valor($con, 'telefone')
            )
        );

        $idContato = (int) $conexao->lastInsertId();


        $q = $conexao->prepare(
            'INSERT INTO Residente_Contato (
                id_residente,
                id_contato,
                grau_parentesco,
                responsavel_legal,
                contato_emergencia,
                contato_principal
            )
            VALUES (?, ?, ?, ?, ?, ?)'
        );

        $q->execute(
            array(
                $id,
                $idContato,
                nulo(valor($con, 'grauParentesco')),
                !empty($con['responsavelLegal']) ? 1 : 0,
                !empty($con['contatoEmergencia']) ? 1 : 0,
                !empty($con['contatoPrincipal']) ? 1 : 0
            )
        );
    }


    $conexao->commit();


    responder(
        201,
        true,
        'Residente cadastrado com sucesso.',
        array(
            'id_residente' => $id,
            'numero_prontuario' => $prontuario
        )
    );
} catch (PDOException $e) {
    if (isset($conexao) && $conexao->inTransaction()) {
        $conexao->rollBack();
    }

    error_log(
        'Residentes API: ' . $e->getMessage()
    );

    if ($e->getCode() === '23000') {
        responder(
            409,
            false,
            'CPF ou prontuário já cadastrado.'
        );
    }

    responder(
        500,
        false,
        'Não foi possível processar os dados do residente.'
    );
} catch (Exception $e) {
    if (isset($conexao) && $conexao->inTransaction()) {
        $conexao->rollBack();
    }

    error_log(
        'Residentes API: ' . $e->getMessage()
    );

    responder(
        500,
        false,
        'Erro interno ao processar o residente.'
    );
}