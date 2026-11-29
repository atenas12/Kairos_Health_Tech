<?php

require_once __DIR__ . '/Bootstrap.php';

try {
    $c = (new Database())->conectar();

    $q = $c->query(
        'SELECT id_cargo, nome_cargo, exige_registro_profissional, conselho_padrao
        FROM Cargo
        WHERE status = 1
        ORDER BY nome_cargo'
    );

    responder(
        200,
        true,
        'Cargos carregados.',
        array(
            'cargos' => $q->fetchAll()
        )
    );
} catch (Exception $e) {
    error_log('Cargos: ' . $e->getMessage());

    responder(
        500,
        false,
        'Não foi possível carregar os cargos.'
    );
}