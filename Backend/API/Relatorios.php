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


    $c = (new Database())->conectar();
    $inst = instituicao_atual($c);


    if (isset($_GET['acao']) && $_GET['acao'] === 'documentos') {
        $q = $c->prepare(
            'SELECT
                RG.nome_arquivo,
                RG.caminho_arquivo,
                RG.formato,
                RG.data_geracao,
                TR.nome_relatorio
            FROM Relatorio_Gerado RG
            JOIN Tipo_Relatorio TR
                ON TR.id_tipo_relatorio = RG.id_tipo_relatorio
            WHERE RG.id_instituicao = ?
                AND RG.status = "Disponivel"
            ORDER BY RG.data_geracao DESC
            LIMIT 50'
        );

        $q->execute(
            array(
                $inst
            )
        );

        responder(
            200,
            true,
            'Documentos carregados.',
            array(
                'documentos' => $q->fetchAll()
            )
        );
    }


    $tipo = isset($_GET['tipo'])
        ? trim($_GET['tipo'])
        : '';

    $ini = isset($_GET['dataInicial'])
        ? trim($_GET['dataInicial'])
        : '';

    $fim = isset($_GET['dataFinal'])
        ? trim($_GET['dataFinal'])
        : '';


    if ($tipo === '') {
        responder(
            422,
            false,
            'Selecione um tipo de relatório.'
        );
    }

    if ($ini !== '' && $fim !== '' && $ini > $fim) {
        responder(
            422,
            false,
            'A data inicial não pode ser posterior à data final.'
        );
    }


    $p = array(
        ':inst' => $inst
    );


    if ($tipo === 'residentes') {
        $sql = 'SELECT
                    numero_prontuario,
                    nome_completo,
                    data_nascimento,
                    data_entrada,
                    status
                FROM Residente
                WHERE id_instituicao = :inst';

        if ($ini !== '') {
            $sql .= ' AND data_entrada >= :ini';

            $p[':ini'] = $ini;
        }

        if ($fim !== '') {
            $sql .= ' AND data_entrada <= :fim';

            $p[':fim'] = $fim;
        }

        $sql .= ' ORDER BY nome_completo';
    } elseif ($tipo === 'cuidados') {
        $sql = 'SELECT
                    RC.data_hora_registro,
                    R.nome_completo AS residente,
                    TR.nome_tipo AS tipo,
                    U.nome_completo AS responsavel,
                    RC.detalhes
                FROM Registro_Cuidado RC
                JOIN Residente R
                    ON R.id_residente = RC.id_residente
                JOIN Tipo_Registro TR
                    ON TR.id_tipo_registro = RC.id_tipo_registro
                JOIN Usuario U
                    ON U.id_usuario = RC.id_usuario
                WHERE R.id_instituicao = :inst';

        if ($ini !== '') {
            $sql .= ' AND DATE(RC.data_hora_registro) >= :ini';

            $p[':ini'] = $ini;
        }

        if ($fim !== '') {
            $sql .= ' AND DATE(RC.data_hora_registro) <= :fim';

            $p[':fim'] = $fim;
        }

        $sql .= ' ORDER BY RC.data_hora_registro DESC';
    } elseif ($tipo === 'medicamentos') {
        $sql = 'SELECT
                    COALESCE(
                        AM.data_hora_administracao,
                        AM.data_hora_prevista
                    ) AS data_hora,
                    R.nome_completo AS residente,
                    M.nome_medicamento AS medicamento,
                    U.nome_completo AS responsavel,
                    AM.status
                FROM Administracao_Medicamento AM
                JOIN Medicamento_Residente MR
                    ON MR.id_medicamento_residente = AM.id_medicamento_residente
                JOIN Medicamento M
                    ON M.id_medicamento = MR.id_medicamento
                JOIN Residente R
                    ON R.id_residente = MR.id_residente
                JOIN Usuario U
                    ON U.id_usuario = AM.id_usuario
                WHERE R.id_instituicao = :inst';

        if ($ini !== '') {
            $sql .= ' AND DATE(
                COALESCE(
                    AM.data_hora_administracao,
                    AM.data_hora_prevista
                )
            ) >= :ini';

            $p[':ini'] = $ini;
        }

        if ($fim !== '') {
            $sql .= ' AND DATE(
                COALESCE(
                    AM.data_hora_administracao,
                    AM.data_hora_prevista
                )
            ) <= :fim';

            $p[':fim'] = $fim;
        }

        $sql .= ' ORDER BY data_hora DESC';
    } elseif ($tipo === 'usuarios') {
        $sql = 'SELECT
                    U.nome_completo,
                    U.email,
                    P.nome_perfil,
                    U.status,
                    U.data_cadastro
                FROM Usuario U
                JOIN Perfil_Acesso P
                    ON P.id_perfil = U.id_perfil
                WHERE U.id_instituicao = :inst';

        if ($ini !== '') {
            $sql .= ' AND DATE(U.data_cadastro) >= :ini';

            $p[':ini'] = $ini;
        }

        if ($fim !== '') {
            $sql .= ' AND DATE(U.data_cadastro) <= :fim';

            $p[':fim'] = $fim;
        }

        $sql .= ' ORDER BY U.nome_completo';
    } else {
        responder(
            422,
            false,
            'Tipo de relatório não reconhecido.'
        );
    }


    $q = $c->prepare($sql);

    $q->execute($p);


    responder(
        200,
        true,
        'Relatório consultado.',
        array(
            'tipo' => $tipo,
            'resultados' => $q->fetchAll()
        )
    );
} catch (Exception $e) {
    error_log(
        'Relatorios: ' . $e->getMessage()
    );

    responder(
        500,
        false,
        'Não foi possível consultar os relatórios.'
    );
}