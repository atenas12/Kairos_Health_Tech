<?php

session_start();

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../Config/Database.php';


function responder($codigo, $sucesso, $mensagem, $dados = array())
{
    http_response_code($codigo);

    echo json_encode(
        array(
            'sucesso' => $sucesso,
            'mensagem' => $mensagem,
            'dados' => $dados
        ),
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );

    exit;
}


function corpo_json()
{
    $raw = file_get_contents('php://input');
    $dados = json_decode($raw, true);

    if (!is_array($dados)) {
        responder(400, false, 'Os dados enviados são inválidos.');
    }

    return $dados;
}


function valor($dados, $chave, $padrao = '')
{
    return isset($dados[$chave]) ? trim((string)$dados[$chave]) : $padrao;
}


function nulo($valor)
{
    return $valor === '' ? null : $valor;
}


function instituicao_atual($conexao)
{
    if (!empty($_SESSION['instituicao_id'])) {
        return (int)$_SESSION['instituicao_id'];
    }

    $q = $conexao->query(
        'SELECT id_instituicao
        FROM Instituicao
        WHERE status = 1
        ORDER BY id_instituicao
        LIMIT 1'
    );

    $r = $q->fetch();

    if (!$r) {
        responder(409, false, 'Nenhuma instituição ativa foi encontrada.');
    }

    return (int)$r['id_instituicao'];
}


function cpf_formatado($cpf)
{
    if (!$cpf || strlen($cpf) !== 11) {
        return $cpf;
    }

    return substr($cpf, 0, 3) . '.' .
        substr($cpf, 3, 3) . '.' .
        substr($cpf, 6, 3) . '-' .
        substr($cpf, 9, 2);
}