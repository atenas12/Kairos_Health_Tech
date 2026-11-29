<?php

require_once __DIR__ . '/Bootstrap.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        responder(
            405,
            false,
            'Método não permitido.'
        );
    }


    $conexao = (new Database())->conectar();
    $instituicao = instituicao_atual($conexao);

    $usuarioNome = isset($_SESSION['usuario_nome'])
        ? $_SESSION['usuario_nome']
        : '';


    if ($usuarioNome === '') {
        $q = $conexao->prepare(
            'SELECT nome_completo
            FROM Usuario
            WHERE id_instituicao = ?
                AND status = 1
            ORDER BY id_usuario
            LIMIT 1'
        );

        $q->execute(
            array(
                $instituicao
            )
        );

        $u = $q->fetch();

        $usuarioNome = $u
            ? $u['nome_completo']
            : 'Usuário';
    }


    $q = $conexao->prepare(
        'SELECT COUNT(*) total
        FROM Residente
        WHERE id_instituicao = ?
            AND status = "Ativo"'
    );

    $q->execute(
        array(
            $instituicao
        )
    );

    $totalResidentes = (int) $q->fetch()['total'];


    $q = $conexao->prepare(
        'SELECT COUNT(*) total
        FROM Residente
        WHERE id_instituicao = ?
            AND YEAR(data_cadastro) = YEAR(CURDATE())
            AND MONTH(data_cadastro) = MONTH(CURDATE())'
    );

    $q->execute(
        array(
            $instituicao
        )
    );

    $novos = (int) $q->fetch()['total'];


    $q = $conexao->prepare(
        'SELECT COUNT(*) total
        FROM Usuario
        WHERE id_instituicao = ?
            AND status = 1'
    );

    $q->execute(
        array(
            $instituicao
        )
    );

    $usuarios = (int) $q->fetch()['total'];


    $q = $conexao->prepare(
        'SELECT COUNT(*) total
        FROM Registro_Cuidado RC
        JOIN Residente R
            ON R.id_residente = RC.id_residente
        WHERE R.id_instituicao = ?
            AND DATE(RC.data_hora_registro) = CURDATE()'
    );

    $q->execute(
        array(
            $instituicao
        )
    );

    $registros = (int) $q->fetch()['total'];


    $q = $conexao->prepare(
        'SELECT
            COALESCE(
                NULLIF(sexo, ""),
                "Não informado"
            ) rotulo,
            COUNT(*) total
        FROM Residente
        WHERE id_instituicao = ?
            AND status = "Ativo"
        GROUP BY COALESCE(
            NULLIF(sexo, ""),
            "Não informado"
        )
        ORDER BY total DESC'
    );

    $q->execute(
        array(
            $instituicao
        )
    );

    $genero = $q->fetchAll();


    $sql = 'SELECT
                CASE
                    WHEN TIMESTAMPDIFF(
                        YEAR,
                        data_nascimento,
                        CURDATE()
                    ) < 60
                        THEN "Até 59 anos"

                    WHEN TIMESTAMPDIFF(
                        YEAR,
                        data_nascimento,
                        CURDATE()
                    ) BETWEEN 60 AND 69
                        THEN "60 a 69 anos"

                    WHEN TIMESTAMPDIFF(
                        YEAR,
                        data_nascimento,
                        CURDATE()
                    ) BETWEEN 70 AND 79
                        THEN "70 a 79 anos"

                    ELSE "80 anos ou mais"
                END rotulo,
                COUNT(*) total
            FROM Residente
            WHERE id_instituicao = ?
                AND status = "Ativo"
            GROUP BY rotulo
            ORDER BY MIN(
                TIMESTAMPDIFF(
                    YEAR,
                    data_nascimento,
                    CURDATE()
                )
            )';

    $q = $conexao->prepare($sql);

    $q->execute(
        array(
            $instituicao
        )
    );

    $idades = $q->fetchAll();


    responder(
        200,
        true,
        'Painel carregado.',
        array(
            'usuario' => array(
                'nome' => $usuarioNome
            ),
            'indicadores' => array(
                'total_residentes' => $totalResidentes,
                'novos_cadastros_mes' => $novos,
                'usuarios_ativos' => $usuarios,
                'registros_hoje' => $registros
            ),
            'residentes_por_genero' => $genero,
            'residentes_por_idade' => $idades
        )
    );
} catch (Exception $e) {
    error_log(
        'Dashboard: ' . $e->getMessage()
    );

    responder(
        500,
        false,
        'Não foi possível carregar o resumo da instituição.'
    );
}