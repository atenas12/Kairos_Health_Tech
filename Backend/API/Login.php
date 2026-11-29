<?php

session_start();

header(
    'Content-Type: application/json; charset=utf-8'
);

require_once __DIR__ . '/../Config/Database.php';


function responder($codigo, $sucesso, $mensagem, $dados = array())
{
    http_response_code($codigo);

    echo json_encode(
        array_merge(
            array(
                'sucesso' => $sucesso,
                'mensagem' => $mensagem
            ),
            $dados
        ),
        JSON_UNESCAPED_UNICODE
    );

    exit;
}


if ($_SERVER['REQUEST_METHOD'] !== 'POST') {

    responder(
        405,
        false,
        'Método não permitido.'
    );

}


$email = isset($_POST['email'])
    ? trim($_POST['email'])
    : '';

$senha = isset($_POST['senha'])
    ? $_POST['senha']
    : '';


if ($email === '' || $senha === '') {

    responder(
        400,
        false,
        'Informe o e-mail e a senha.'
    );

}


if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {

    responder(
        400,
        false,
        'Informe um e-mail válido.'
    );

}


try {

    $database = new Database();

    $conexao =
        $database->conectar();


    $consulta = $conexao->prepare(
        'SELECT
            U.id_usuario,
            U.id_instituicao,
            U.id_perfil,
            U.nome_completo,
            U.email,
            U.senha_hash,
            U.status,
            U.bloqueado_ate,
            P.nome_perfil
        FROM Usuario U
        INNER JOIN Perfil_Acesso P
            ON P.id_perfil = U.id_perfil
        WHERE U.email = ?
        LIMIT 1'
    );


    $consulta->execute(
        array($email)
    );


    $usuario =
        $consulta->fetch();


    /*
     * A mensagem e intencionalmente igual
     * independentemente de o e-mail ou a senha
     * estarem incorretos.
     */

    if (
        !$usuario ||
        !password_verify(
            $senha,
            $usuario['senha_hash']
        )
    ) {

        responder(
            401,
            false,
            'E-mail ou senha inválidos.'
        );

    }


    if (!(bool) $usuario['status']) {

        responder(
            403,
            false,
            'Este usuário está inativo.'
        );

    }


    if (
        !empty($usuario['bloqueado_ate']) &&
        strtotime($usuario['bloqueado_ate']) > time()
    ) {

        responder(
            403,
            false,
            'Este usuário está temporariamente bloqueado.'
        );

    }


    session_regenerate_id(true);


    $_SESSION['usuario_id'] =
        (int) $usuario['id_usuario'];

    $_SESSION['instituicao_id'] =
        (int) $usuario['id_instituicao'];

    $_SESSION['perfil_id'] =
        (int) $usuario['id_perfil'];

    $_SESSION['usuario_nome'] =
        $usuario['nome_completo'];

    $_SESSION['usuario_email'] =
        $usuario['email'];

    $_SESSION['perfil_nome'] =
        $usuario['nome_perfil'];


    $atualizar = $conexao->prepare(
        'UPDATE Usuario
         SET
            ultimo_acesso_em = CURRENT_TIMESTAMP,
            tentativas_login = 0,
            bloqueado_ate = NULL
         WHERE id_usuario = ?'
    );


    $atualizar->execute(
        array(
            $usuario['id_usuario']
        )
    );


    responder(
        200,
        true,
        'Login realizado com sucesso.',
        array(
            'redirecionamento' =>
                'Painel_Principal.html'
        )
    );


} catch (Exception $erro) {

    error_log(
        'Erro no login: ' .
        $erro->getMessage()
    );


    responder(
        500,
        false,
        'Não foi possível realizar o login.'
    );

}