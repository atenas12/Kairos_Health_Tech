<?php

require_once __DIR__ . '/Bootstrap.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        responder(405, false, 'Método não permitido.');
    }

    $conexao = (new Database())->conectar();

    $consulta = $conexao->query(
        'SELECT id_categoria, nome_categoria, descricao
        FROM Categoria_Medicamento
        WHERE status = 1
        ORDER BY nome_categoria'
    );

    responder(
        200,
        true,
        'Categorias carregadas.',
        array(
            'categorias' => $consulta->fetchAll()
        )
    );
} catch (Exception $erro) {
    error_log('Categorias de medicamento: ' . $erro->getMessage());

    responder(
        500,
        false,
        'Não foi possível carregar as categorias de medicamento.'
    );
}