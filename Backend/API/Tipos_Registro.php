<?php

require_once __DIR__ . '/Bootstrap.php';

try {
    $c = (new Database())->conectar();

    $q = $c->query(
        'SELECT
            id_tipo_registro,
            nome_tipo,
            descricao
        FROM Tipo_Registro
        WHERE status = 1
        ORDER BY nome_tipo'
    );

    responder(
        200,
        true,
        'Tipos de registro carregados.',
        array(
            'tipos' => $q->fetchAll()
        )
    );
} catch (Exception $e) {
    error_log(
        'Tipos registro: ' . $e->getMessage()
    );

    responder(
        500,
        false,
        'Não foi possível carregar os tipos de registro.'
    );
}