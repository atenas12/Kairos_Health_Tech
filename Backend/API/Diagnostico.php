<?php

ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');

error_reporting(E_ALL);

header(
    'Content-Type: text/plain; charset=utf-8'
);


echo "========================================\n";
echo "DIAGNOSTICO DO BACKEND KAIROS\n";
echo "========================================\n\n";


echo "ETAPA 1 - PHP\n";

echo "Versao PHP: " .
    PHP_VERSION .
    "\n";

echo "PHP funcionando.\n\n";


echo "ETAPA 2 - Bootstrap.php\n";

$caminho_bootstrap =
    __DIR__ . '/Bootstrap.php';

echo "Caminho: " .
    $caminho_bootstrap .
    "\n";

if (!file_exists($caminho_bootstrap)) {

    exit(
        "ERRO: Bootstrap.php nao encontrado.\n"
    );

}

echo "Bootstrap.php encontrado.\n";

require_once $caminho_bootstrap;

echo "Bootstrap.php carregado.\n\n";


echo "ETAPA 3 - Database\n";

if (!class_exists('Database')) {

    exit(
        "ERRO: Classe Database nao encontrada.\n"
    );

}

echo "Classe Database encontrada.\n\n";


echo "ETAPA 4 - PDO\n";

if (!class_exists('PDO')) {

    exit(
        "ERRO: PDO nao disponivel.\n"
    );

}

echo "PDO disponivel.\n";

echo "Drivers: " .
    implode(
        ', ',
        PDO::getAvailableDrivers()
    ) .
    "\n\n";


echo "ETAPA 5 - Conexao MySQL\n";

try {

    $database =
        new Database();

    $conexao =
        $database->conectar();

    echo "Conexao MySQL realizada.\n\n";

} catch (Throwable $erro) {

    exit(
        "ERRO NA CONEXAO:\n" .
        $erro->getMessage() .
        "\n"
    );

}


echo "ETAPA 6 - Instituicao atual\n";

try {

    $id_instituicao =
        instituicao_atual(
            $conexao
        );

    echo "ID da instituicao: " .
        $id_instituicao .
        "\n\n";

} catch (Throwable $erro) {

    exit(
        "ERRO NA INSTITUICAO:\n" .
        $erro->getMessage() .
        "\n"
    );

}


echo "ETAPA 7 - Tabela Residente\n";

try {

    $consulta =
        $conexao->prepare(
            'SELECT COUNT(*) AS total
             FROM Residente
             WHERE id_instituicao = ?'
        );

    $consulta->execute(
        array(
            $id_instituicao
        )
    );

    $resultado =
        $consulta->fetch();

    echo "Tabela Residente encontrada.\n";

    echo "Total: " .
        $resultado['total'] .
        "\n\n";

} catch (Throwable $erro) {

    exit(
        "ERRO NA CONSULTA RESIDENTE:\n" .
        $erro->getMessage() .
        "\n"
    );

}


echo "========================================\n";
echo "DIAGNOSTICO CONCLUIDO COM SUCESSO\n";
echo "========================================\n";