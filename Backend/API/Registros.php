<?php

require_once __DIR__ . '/Bootstrap.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        responder(
            405,
            false,
            'Esta tela permite somente consulta de registros.'
        );
    }


    $c = (new Database())->conectar();
    $inst = instituicao_atual($c);


    $sql = 'SELECT
                RC.id_registro,
                RC.data_hora_registro,
                RC.detalhes,
                RC.observacao,
                RC.status,
                R.id_residente,
                R.nome_completo AS residente_nome,
                R.numero_prontuario,
                TR.nome_tipo,
                U.nome_completo AS usuario_nome,
                P.nome_perfil
            FROM Registro_Cuidado RC
            JOIN Residente R
                ON R.id_residente = RC.id_residente
            JOIN Tipo_Registro TR
                ON TR.id_tipo_registro = RC.id_tipo_registro
            JOIN Usuario U
                ON U.id_usuario = RC.id_usuario
            JOIN Perfil_Acesso P
                ON P.id_perfil = U.id_perfil
            WHERE R.id_instituicao = :inst';

    $p = array(
        ':inst' => $inst
    );


    $res = isset($_GET['residente'])
        ? (int) $_GET['residente']
        : 0;

    $tipo = isset($_GET['tipo'])
        ? (int) $_GET['tipo']
        : 0;

    $ini = isset($_GET['dataInicial'])
        ? trim($_GET['dataInicial'])
        : '';

    $fim = isset($_GET['dataFinal'])
        ? trim($_GET['dataFinal'])
        : '';


    if ($res > 0) {
        $sql .= ' AND RC.id_residente = :res';

        $p[':res'] = $res;
    }

    if ($tipo > 0) {
        $sql .= ' AND RC.id_tipo_registro = :tipo';

        $p[':tipo'] = $tipo;
    }

    if ($ini !== '') {
        $sql .= ' AND DATE(RC.data_hora_registro) >= :ini';

        $p[':ini'] = $ini;
    }

    if ($fim !== '') {
        $sql .= ' AND DATE(RC.data_hora_registro) <= :fim';

        $p[':fim'] = $fim;
    }


    $sql .= ' ORDER BY RC.data_hora_registro DESC LIMIT 500';


    $q = $c->prepare($sql);

    $q->execute($p);


    responder(
        200,
        true,
        'Registros consultados.',
        array(
            'registros' => $q->fetchAll()
        )
    );
} catch (Exception $e) {
    error_log(
        'Registros: ' . $e->getMessage()
    );

    responder(
        500,
        false,
        'Não foi possível consultar os registros.'
    );
}