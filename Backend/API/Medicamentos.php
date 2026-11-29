<?php

require_once __DIR__ . '/Bootstrap.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        responder(
            405,
            false,
            'Esta tela permite somente consulta de medicamentos.'
        );
    }


    $conexao = (new Database())->conectar();
    $instituicao = instituicao_atual($conexao);


    $sql = 'SELECT
                MR.id_medicamento_residente,
                MR.dosagem,
                MR.frequencia,
                MR.via_administracao,
                MR.horario_administracao,
                MR.data_inicio,
                MR.data_fim,
                MR.situacao,
                MR.prescrito_por,
                M.id_medicamento,
                M.nome_medicamento,
                M.principio_ativo,
                M.apresentacao,
                M.concentracao,
                C.id_categoria,
                C.nome_categoria AS categoria,
                R.id_residente,
                R.nome_completo AS residente_nome,
                R.numero_prontuario
            FROM Medicamento_Residente MR
            INNER JOIN Medicamento M
                ON M.id_medicamento = MR.id_medicamento
            INNER JOIN Categoria_Medicamento C
                ON C.id_categoria = M.id_categoria
            INNER JOIN Residente R
                ON R.id_residente = MR.id_residente
            WHERE R.id_instituicao = :instituicao';


    $parametros = array(
        ':instituicao' => $instituicao
    );


    $busca = isset($_GET['busca'])
        ? trim($_GET['busca'])
        : '';

    $residente = isset($_GET['residente'])
        ? (int) $_GET['residente']
        : 0;

    $situacao = isset($_GET['situacao'])
        ? trim($_GET['situacao'])
        : '';

    $categoria = isset($_GET['categoria'])
        ? (int) $_GET['categoria']
        : 0;


    if ($busca !== '') {
        $sql .= ' AND (
            M.nome_medicamento LIKE :busca
            OR M.principio_ativo LIKE :busca
        )';

        $parametros[':busca'] = '%' . $busca . '%';
    }

    if ($residente > 0) {
        $sql .= ' AND MR.id_residente = :residente';

        $parametros[':residente'] = $residente;
    }

    if ($situacao !== '') {
        $sql .= ' AND MR.situacao = :situacao';

        $parametros[':situacao'] = $situacao;
    }

    if ($categoria > 0) {
        $sql .= ' AND M.id_categoria = :categoria';

        $parametros[':categoria'] = $categoria;
    }


    $sql .= ' ORDER BY R.nome_completo, M.nome_medicamento';


    $consulta = $conexao->prepare($sql);

    $consulta->execute($parametros);


    responder(
        200,
        true,
        'Medicamentos consultados.',
        array(
            'medicamentos' => $consulta->fetchAll()
        )
    );
} catch (Exception $erro) {
    error_log(
        'Medicamentos: ' . $erro->getMessage()
    );

    responder(
        500,
        false,
        'Não foi possível consultar os medicamentos.'
    );
}