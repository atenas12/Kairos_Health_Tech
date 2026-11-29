<?php

require_once __DIR__ . '/Bootstrap.php';


function booleano($valor)
{
    return !empty($valor) ? 1 : 0;
}


try {
    $conexao = (new Database())->conectar();

    $idInstituicao = instituicao_atual($conexao);
    $idUsuario = !empty($_SESSION['usuario_id']) ? (int) $_SESSION['usuario_id'] : 0;

    if ($idUsuario < 1) {
        $q = $conexao->prepare(
            'SELECT id_usuario
            FROM Usuario
            WHERE id_instituicao = ?
                AND status = 1
            ORDER BY id_usuario
            LIMIT 1'
        );

        $q->execute(
            array(
                $idInstituicao
            )
        );

        $u = $q->fetch();

        if (!$u) {
            responder(
                409,
                false,
                'Nenhum usuário ativo foi encontrado para as preferências.'
            );
        }

        $idUsuario = (int) $u['id_usuario'];
    }


    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $q = $conexao->prepare(
            'SELECT
                I.*,
                CONCAT_WS(
                    ", ",
                    EI.logradouro,
                    EI.numero,
                    EI.complemento,
                    EI.bairro,
                    CONCAT(EI.cidade, "/", EI.estado),
                    EI.cep
                ) AS endereco_completo
            FROM Instituicao I
            LEFT JOIN Endereco_Instituicao EI
                ON EI.id_instituicao = I.id_instituicao
            WHERE I.id_instituicao = ?
            LIMIT 1'
        );

        $q->execute(
            array(
                $idInstituicao
            )
        );

        $instituicao = $q->fetch();

        $q = $conexao->prepare(
            'SELECT *
            FROM Preferencia_Usuario
            WHERE id_usuario = ?
            LIMIT 1'
        );

        $q->execute(
            array(
                $idUsuario
            )
        );

        $preferencia = $q->fetch();

        $q = $conexao->prepare(
            'SELECT *
            FROM Configuracao_Seguranca
            WHERE id_instituicao = ?
            LIMIT 1'
        );

        $q->execute(
            array(
                $idInstituicao
            )
        );

        $seguranca = $q->fetch();

        $q = $conexao->prepare(
            'SELECT *
            FROM Configuracao_Sistema
            WHERE id_instituicao = ?
            LIMIT 1'
        );

        $q->execute(
            array(
                $idInstituicao
            )
        );

        $sistema = $q->fetch();

        responder(
            200,
            true,
            'Configurações carregadas.',
            array(
                'instituicao' => $instituicao,
                'preferencia' => $preferencia,
                'seguranca' => $seguranca,
                'sistema' => $sistema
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

    $dados = corpo_json();

    $instituicao = isset($dados['instituicao'])
        ? $dados['instituicao']
        : array();

    $preferencia = isset($dados['preferencia'])
        ? $dados['preferencia']
        : array();

    $seguranca = isset($dados['seguranca'])
        ? $dados['seguranca']
        : array();

    $sistema = isset($dados['sistema'])
        ? $dados['sistema']
        : array();

    $nome = valor($instituicao, 'nomeInstituicao');
    $email = valor($instituicao, 'emailInstitucional');

    $cnpj = preg_replace(
        '/\D/',
        '',
        valor($instituicao, 'cnpj')
    );

    if ($nome === '') {
        responder(
            422,
            false,
            'Informe o nome da instituição.'
        );
    }

    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        responder(
            422,
            false,
            'Informe um e-mail institucional válido.'
        );
    }

    if ($cnpj !== '' && strlen($cnpj) !== 14) {
        responder(
            422,
            false,
            'O CNPJ deve conter 14 dígitos.'
        );
    }


    $tamanho = (int) ($seguranca['tamanhoMinimoSenha'] ?? 8);
    $tempo = (int) ($seguranca['tempoInatividadeMinutos'] ?? 15);
    $itens = (int) ($preferencia['itensPorPagina'] ?? 10);

    if ($tamanho < 8 || $tamanho > 64) {
        responder(
            422,
            false,
            'O tamanho mínimo da senha deve estar entre 8 e 64 caracteres.'
        );
    }

    if ($tempo < 5 || $tempo > 1440) {
        responder(
            422,
            false,
            'O tempo de inatividade é inválido.'
        );
    }

    if (!in_array($itens, array(10, 20, 30, 50), true)) {
        responder(
            422,
            false,
            'A quantidade de itens por página é inválida.'
        );
    }


    $conexao->beginTransaction();

    $q = $conexao->prepare(
        'UPDATE Instituicao
        SET nome_fantasia = ?,
            cnpj = ?,
            email = ?
        WHERE id_instituicao = ?'
    );

    $q->execute(
        array(
            $nome,
            nulo($cnpj),
            nulo($email),
            $idInstituicao
        )
    );


    $q = $conexao->prepare(
        'INSERT INTO Preferencia_Usuario (
            id_usuario,
            tema,
            tamanho_fonte,
            acessibilidade_ativa,
            reduzir_animacoes,
            itens_por_pagina
        )
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            tema = VALUES(tema),
            tamanho_fonte = VALUES(tamanho_fonte),
            acessibilidade_ativa = VALUES(acessibilidade_ativa),
            reduzir_animacoes = VALUES(reduzir_animacoes),
            itens_por_pagina = VALUES(itens_por_pagina)'
    );

    $q->execute(
        array(
            $idUsuario,
            valor($preferencia, 'tema', 'Claro'),
            valor($preferencia, 'tamanhoFonte', 'Normal'),
            booleano($preferencia['acessibilidadeAtiva'] ?? false),
            booleano($preferencia['reduzirAnimacoes'] ?? false),
            $itens
        )
    );


    $q = $conexao->prepare(
        'INSERT INTO Configuracao_Seguranca (
            id_instituicao,
            tamanho_minimo_senha,
            tempo_inatividade_minutos,
            exigir_maiusculas_minusculas,
            exigir_numeros,
            exigir_caracteres_especiais
        )
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            tamanho_minimo_senha = VALUES(tamanho_minimo_senha),
            tempo_inatividade_minutos = VALUES(tempo_inatividade_minutos),
            exigir_maiusculas_minusculas = VALUES(exigir_maiusculas_minusculas),
            exigir_numeros = VALUES(exigir_numeros),
            exigir_caracteres_especiais = VALUES(exigir_caracteres_especiais)'
    );

    $q->execute(
        array(
            $idInstituicao,
            $tamanho,
            $tempo,
            booleano($seguranca['exigirMaiusculasMinusculas'] ?? false),
            booleano($seguranca['exigirNumeros'] ?? false),
            booleano($seguranca['exigirCaracteresEspeciais'] ?? false)
        )
    );


    $q = $conexao->prepare(
        'INSERT INTO Configuracao_Sistema (
            id_instituicao,
            backup_automatico,
            frequencia_backup
        )
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
            backup_automatico = VALUES(backup_automatico),
            frequencia_backup = VALUES(frequencia_backup)'
    );

    $q->execute(
        array(
            $idInstituicao,
            booleano($sistema['backupAutomatico'] ?? false),
            nulo(valor($sistema, 'frequenciaBackup'))
        )
    );

    $conexao->commit();

    responder(
        200,
        true,
        'Configurações salvas com sucesso.'
    );
} catch (Exception $erro) {
    if (isset($conexao) && $conexao->inTransaction()) {
        $conexao->rollBack();
    }

    error_log('Configurações: ' . $erro->getMessage());

    responder(
        500,
        false,
        'Não foi possível processar as configurações.'
    );
}