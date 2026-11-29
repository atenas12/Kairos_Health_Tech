<?php

require_once __DIR__ . '/Bootstrap.php';

try {
    $c = (new Database())->conectar();

    $q = $c->query(
        'SELECT
            id_tipo_relatorio,
            nome_relatorio,
            escopo,
            descricao
        FROM Tipo_Relatorio
        WHERE status = 1
        ORDER BY nome_relatorio'
    );

    responder(
        200,
        true,
        'Tipos carregados.',
        array(
            'tipos' => $q->fetchAll()
        )
    );
} catch (Exception $e) {
    error_log(
        'Tipos relatorio: ' . $e->getMessage()
    );

    responder(
        500,
        false,
        'Não foi possível carregar os tipos de relatório.'
    );
}