const formulario_login = document.querySelector("#formulario-login");
const campo_email = document.querySelector("#email");
const campo_senha = document.querySelector("#senha");
const botao_alternar_senha = document.querySelector("#alternar-senha");
const botao_login = document.querySelector("#botao-login");
const mensagem_login = document.querySelector("#mensagem-login");
const link_recuperacao = document.querySelector("#link-recuperacao");


const API_LOGIN =
    "../../Backend/API/Login.php";


//VISUALIZAR SENHA
if (botao_alternar_senha && campo_senha) {
    botao_alternar_senha.addEventListener("click", function () {
        const senha_visivel = campo_senha.type === "text";

        campo_senha.type = senha_visivel ? "password" : "text";

        botao_alternar_senha.setAttribute(
            "aria-pressed",
            String(!senha_visivel)
        );

        botao_alternar_senha.setAttribute(
            "aria-label",
            senha_visivel ? "Mostrar senha" : "Ocultar senha"
        );
    });
}


//LOGIN
if (formulario_login && campo_email && campo_senha && mensagem_login) {
    formulario_login.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const email = campo_email.value.trim();
        const senha = campo_senha.value;

        mensagem_login.textContent = "";

        mensagem_login.classList.remove(
            "mensagem-formulario--erro",
            "mensagem-formulario--sucesso"
        );

        if (email === "") {
            mensagem_login.textContent = "Informe o e-mail.";
            mensagem_login.classList.add("mensagem-formulario--erro");

            campo_email.focus();

            return;
        }

        if (!campo_email.checkValidity()) {
            mensagem_login.textContent = "Informe um e-mail válido.";
            mensagem_login.classList.add("mensagem-formulario--erro");

            campo_email.focus();

            return;
        }

        if (senha === "") {
            mensagem_login.textContent = "Informe a senha.";
            mensagem_login.classList.add("mensagem-formulario--erro");

            campo_senha.focus();

            return;
        }

        const dados = new FormData();

        dados.append("email", email);
        dados.append("senha", senha);

        if (botao_login) {
            botao_login.disabled = true;

            const texto_botao = botao_login.querySelector("span");

            if (texto_botao) {
                texto_botao.textContent = "Entrando...";
            }
        }

        try {
            const resposta = await fetch(
                API_LOGIN,
                {
                    method: "POST",
                    body: dados,
                    credentials: "same-origin"
                }
            );

            const texto_resposta = await resposta.text();

            if (!texto_resposta.trim()) {
                throw new Error(
                    "O servidor retornou uma resposta vazia."
                );
            }

            let resultado;

            try {
                resultado = JSON.parse(texto_resposta);

            } catch (erro_json) {
                console.error(
                    "Resposta recebida do servidor:",
                    texto_resposta
                );

                throw new Error(
                    "O servidor não retornou uma resposta válida."
                );
            }

            if (!resposta.ok || !resultado.sucesso) {
                mensagem_login.textContent =
                    resultado.mensagem ||
                    "Não foi possível realizar o login.";

                mensagem_login.classList.add(
                    "mensagem-formulario--erro"
                );

                return;
            }

            mensagem_login.textContent =
                resultado.mensagem;

            mensagem_login.classList.add(
                "mensagem-formulario--sucesso"
            );

            window.location.href =
                resultado.redirecionamento;

        } catch (erro) {
            console.error(
                "Erro ao realizar login:",
                erro
            );

            mensagem_login.textContent =
                erro.message ||
                "Não foi possível conectar ao servidor.";

            mensagem_login.classList.add(
                "mensagem-formulario--erro"
            );

        } finally {
            if (botao_login) {
                botao_login.disabled = false;

                const texto_botao =
                    botao_login.querySelector("span");

                if (texto_botao) {
                    texto_botao.textContent = "Entrar";
                }
            }
        }
    });
}


//RECUPERAÇÃO DE SENHA
if (link_recuperacao && mensagem_login) {
    link_recuperacao.addEventListener("click", function (evento) {
        evento.preventDefault();

        mensagem_login.classList.remove(
            "mensagem-formulario--sucesso"
        );

        mensagem_login.classList.add(
            "mensagem-formulario--erro"
        );

        mensagem_login.textContent =
            "A recuperação de senha ainda não está disponível.";
    });
}