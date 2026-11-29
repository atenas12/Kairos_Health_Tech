<?php

require_once __DIR__ . '/Bootstrap.php';


function senha_temporaria()
{
    return 'K' .
        bin2hex(random_bytes(4)) .
        '!' .
        random_int(10, 99);
}


try {
    $c = (new Database())->conectar();
    $inst = instituicao_atual($c);


    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $sql = 'SELECT
                    U.id_usuario,
                    U.nome_completo,
                    U.email,
                    U.telefone,
                    U.status,
                    U.tipo_usuario,
                    U.deve_alterar_senha,
                    P.nome_perfil,
                    F.id_funcionario,
                    C.nome_cargo AS cargo
                FROM Usuario U
                JOIN Perfil_Acesso P
                    ON P.id_perfil = U.id_perfil
                LEFT JOIN Funcionario F
                    ON F.id_usuario = U.id_usuario
                LEFT JOIN Cargo C
                    ON C.id_cargo = F.id_cargo
                WHERE U.id_instituicao = :inst';

        $p = array(
            ':inst' => $inst
        );


        $b = isset($_GET['busca'])
            ? trim($_GET['busca'])
            : '';

        $perfil = isset($_GET['perfil'])
            ? (int) $_GET['perfil']
            : 0;

        $st = isset($_GET['status']) && $_GET['status'] !== ''
            ? (int) $_GET['status']
            : null;


        if ($b !== '') {
            $sql .= ' AND (
                U.nome_completo LIKE :b
                OR U.email LIKE :b
            )';

            $p[':b'] = '%' . $b . '%';
        }

        if ($perfil > 0) {
            $sql .= ' AND U.id_perfil = :perfil';

            $p[':perfil'] = $perfil;
        }

        if ($st !== null) {
            $sql .= ' AND U.status = :status';

            $p[':status'] = $st;
        }


        $sql .= ' ORDER BY U.nome_completo';


        $q = $c->prepare($sql);

        $q->execute($p);


        responder(
            200,
            true,
            'Consulta realizada.',
            array(
                'usuarios' => $q->fetchAll()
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
    $acao = valor($d, 'acao');


    if ($acao === 'status') {
        $id = (int) ($d['idUsuario'] ?? 0);
        $st = (int) ($d['status'] ?? -1);

        if ($id < 1 || !in_array($st, array(0, 1), true)) {
            responder(
                422,
                false,
                'Dados de status inválidos.'
            );
        }

        $q = $c->prepare(
            'UPDATE Usuario
            SET status = ?
            WHERE id_usuario = ?
                AND id_instituicao = ?'
        );

        $q->execute(
            array(
                $st,
                $id,
                $inst
            )
        );

        if (!$q->rowCount()) {
            responder(
                404,
                false,
                'Usuário não encontrado ou sem alteração.'
            );
        }

        responder(
            200,
            true,
            $st
                ? 'Usuário ativado.'
                : 'Usuário inativado.'
        );
    }


    $nome = valor($d, 'nomeCompleto');
    $email = valor($d, 'email');
    $telefone = valor($d, 'telefone');
    $idPerfil = (int) ($d['idPerfil'] ?? 0);

    $idCargo = isset($d['idCargo']) && $d['idCargo'] !== null
        ? (int) $d['idCargo']
        : 0;

    $registro = valor($d, 'registroConselho');


    if ($nome === '' || $email === '' || $idPerfil < 1) {
        responder(
            422,
            false,
            'Nome, e-mail e perfil são obrigatórios.'
        );
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        responder(
            422,
            false,
            'Informe um e-mail válido.'
        );
    }


    $q = $c->prepare(
        'SELECT
            id_perfil,
            nome_perfil
        FROM Perfil_Acesso
        WHERE id_perfil = ?
            AND status = 1'
    );

    $q->execute(
        array(
            $idPerfil
        )
    );

    $perfil = $q->fetch();

    if (!$perfil) {
        responder(
            422,
            false,
            'Perfil inválido.'
        );
    }


    $tipo = strtolower($perfil['nome_perfil']);

    $tipoUsuario = strpos($tipo, 'funcion') !== false
        ? 'funcionario'
        : (
            strpos($tipo, 'admin') !== false
                ? 'administrador'
                : (
                    strpos($tipo, 'familiar') !== false
                        ? 'familiar'
                        : 'outro'
                )
        );


    $cargo = null;

    if ($tipoUsuario === 'funcionario') {
        $q = $c->prepare(
            'SELECT *
            FROM Cargo
            WHERE id_cargo = ?
                AND status = 1'
        );

        $q->execute(
            array(
                $idCargo
            )
        );

        $cargo = $q->fetch();

        if (!$cargo) {
            responder(
                422,
                false,
                'Selecione um cargo válido.'
            );
        }

        if (
            (int) $cargo['exige_registro_profissional'] === 1 &&
            $registro === ''
        ) {
            responder(
                422,
                false,
                'Informe o registro profissional.'
            );
        }
    }


    $senha = senha_temporaria();
    $hash = password_hash($senha, PASSWORD_DEFAULT);
    $expira = date('Y-m-d H:i:s', time() + 72 * 3600);


    $c->beginTransaction();


    $q = $c->prepare(
        'INSERT INTO Usuario (
            id_instituicao,
            id_perfil,
            nome_completo,
            email,
            telefone,
            senha_hash,
            tipo_usuario,
            status,
            deve_alterar_senha,
            senha_temporaria_expira_em
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?)'
    );

    $q->execute(
        array(
            $inst,
            $idPerfil,
            $nome,
            $email,
            nulo($telefone),
            $hash,
            $tipoUsuario,
            $expira
        )
    );

    $id = (int) $c->lastInsertId();


    if ($tipoUsuario === 'funcionario') {
        $q = $c->prepare(
            'INSERT INTO Funcionario (
                id_usuario,
                id_cargo,
                conselho_profissional,
                numero_registro
            )
            VALUES (?, ?, ?, ?)'
        );

        $q->execute(
            array(
                $id,
                $idCargo,
                nulo($cargo['conselho_padrao']),
                nulo($registro)
            )
        );
    }


    $q = $c->prepare(
        'INSERT INTO Preferencia_Usuario (
            id_usuario,
            tema,
            tamanho_fonte,
            acessibilidade_ativa,
            reduzir_animacoes,
            itens_por_pagina
        )
        VALUES (?, "Claro", "Normal", 0, 0, 10)'
    );

    $q->execute(
        array(
            $id
        )
    );


    $c->commit();


    responder(
        201,
        true,
        'Usuário cadastrado. Guarde a senha temporária antes de sair desta página.',
        array(
            'id_usuario' => $id,
            'senha_temporaria' => $senha,
            'expira_em' => $expira
        )
    );
} catch (PDOException $e) {
    if (isset($c) && $c->inTransaction()) {
        $c->rollBack();
    }

    error_log(
        'Usuarios: ' . $e->getMessage()
    );

    if ($e->getCode() === '23000') {
        responder(
            409,
            false,
            'Já existe um usuário com este e-mail.'
        );
    }

    responder(
        500,
        false,
        'Não foi possível processar o usuário.'
    );
} catch (Exception $e) {
    if (isset($c) && $c->inTransaction()) {
        $c->rollBack();
    }

    error_log(
        'Usuarios: ' . $e->getMessage()
    );

    responder(
        500,
        false,
        'Erro interno ao processar o usuário.'
    );
}