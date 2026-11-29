<?php

require_once __DIR__ . '/Environment.php';

Environment::carregar(
    dirname(dirname(__DIR__)) . '/.env'
);


class Database
{
    private $conexao = null;


    public function conectar()
    {
        if ($this->conexao !== null) {
            return $this->conexao;
        }


        $host = Environment::obter('DB_HOST');
        $porta = Environment::obter('DB_PORT', '3306');
        $banco = Environment::obter('DB_NAME');
        $usuario = Environment::obter('DB_USER');
        $senha = Environment::obter('DB_PASSWORD');


        if (!$host || !$banco || !$usuario || !$senha) {
            throw new Exception(
                'Configurações do banco incompletas.'
            );
        }


        $dsn = 'mysql:host=' .
            $host .
            ';port=' .
            $porta .
            ';dbname=' .
            $banco .
            ';charset=utf8mb4';


        $this->conexao = new PDO(
            $dsn,
            $usuario,
            $senha,
            array(
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            )
        );


        return $this->conexao;
    }
}