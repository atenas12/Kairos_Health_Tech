<?php

class Environment
{
    public static function carregar($caminho)
    {
        if (!file_exists($caminho)) {
            throw new Exception(
                'Arquivo de ambiente não encontrado.'
            );
        }


        $linhas = file(
            $caminho,
            FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES
        );

        if ($linhas === false) {
            throw new Exception(
                'Não foi possível ler o arquivo de ambiente.'
            );
        }


        foreach ($linhas as $linha) {
            $linha = trim($linha);

            if ($linha === '' || strpos($linha, '#') === 0) {
                continue;
            }


            $posicao = strpos($linha, '=');

            if ($posicao === false) {
                continue;
            }


            $nome = trim(
                substr(
                    $linha,
                    0,
                    $posicao
                )
            );

            $valor = trim(
                trim(
                    substr(
                        $linha,
                        $posicao + 1
                    )
                ),
                "\"'"
            );


            if ($nome === '') {
                continue;
            }


            $_ENV[$nome] = $valor;
            $_SERVER[$nome] = $valor;
        }
    }


    public static function obter($nome, $padrao = null)
    {
        if (isset($_ENV[$nome])) {
            return $_ENV[$nome];
        }

        if (isset($_SERVER[$nome])) {
            return $_SERVER[$nome];
        }

        return $padrao;
    }
}