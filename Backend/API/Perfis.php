<?php

require_once __DIR__ . '/Bootstrap.php';

try {
    $c = (new Database())->conectar();

    $q = $c->query(
        'SELECT id_perfil, nome_perfil
        FROM Perfil_Acesso
        WHERE status = 1
        ORDER BY nome_perfil'
    );

    $perfis = $q->fetchAll();


    foreach ($perfis as &$p) {
        $n = strtolower($p['nome_perfil']);

        $p['tipo_usuario'] = strpos($n, 'funcion') !== false
            ? 'funcionario'
            : (
                strpos($n, 'admin') !== false
                    ? 'administrador'
                    : (
                        strpos($n, 'familiar') !== false
                            ? 'familiar'
                            : 'outro'
                    )
            );
    }


    responder(
        200,
        true,
        'Perfis carregados.',
        array(
            'perfis' => $perfis
        )
    );
} catch (Exception $e) {
    error_log(
        'Perfis: ' . $e->getMessage()
    );

    responder(
        500,
        false,
        'Não foi possível carregar os perfis.'
    );
}