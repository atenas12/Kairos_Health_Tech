/*MENU RESPONSIVO*/

const botao_menu = document.querySelector(".botao_menu");
const menu_navegacao = document.querySelector(".menu_navegacao");

if (botao_menu && menu_navegacao) {

    botao_menu.addEventListener("click", function () {

        const menu_aberto = menu_navegacao.classList.toggle("aberto");

        botao_menu.setAttribute("aria-expanded", menu_aberto);

        if (menu_aberto) {
            botao_menu.setAttribute("aria-label", "Fechar menu");
        } else {
            botao_menu.setAttribute("aria-label", "Abrir menu");
        }

    });


    const links_menu = menu_navegacao.querySelectorAll("a");

    links_menu.forEach(function (link) {

        link.addEventListener("click", function () {

            menu_navegacao.classList.remove("aberto");

            botao_menu.setAttribute("aria-expanded", "false");
            botao_menu.setAttribute("aria-label", "Abrir menu");

        });

    });

}


/*FORMULÁRIO DE CONTATO*/

const formulario_contato = document.querySelector("#formulario_contato");
const mensagem_formulario = document.querySelector("#mensagem_formulario");

if (formulario_contato && mensagem_formulario) {

    formulario_contato.addEventListener("submit", async function (evento) {

        evento.preventDefault();


        /*LIMPA AS MENSAGENS ANTERIORES*/

        mensagem_formulario.textContent = "";

        mensagem_formulario.classList.remove(
            "sucesso",
            "erro"
        );


        /*VALIDAÇÃO DO FORMULÁRIO*/

        if (!formulario_contato.checkValidity()) {

            formulario_contato.reportValidity();

            return;

        }


        /*ENDEREÇO DO FORMSPREE*/

        const endereco_envio = formulario_contato.getAttribute("action");

        if (!endereco_envio) {

            mensagem_formulario.textContent =
                "O endereço de envio do formulário não foi configurado.";

            mensagem_formulario.classList.add("erro");

            return;

        }


        /*BOTÃO DE ENVIO*/

        const botao_enviar = formulario_contato.querySelector(".botao_enviar");

        if (!botao_enviar) {
            return;
        }

        const texto_original = botao_enviar.textContent;

        botao_enviar.disabled = true;
        botao_enviar.textContent = "Enviando...";


        /*DADOS DO FORMULÁRIO*/

        const dados_formulario = new FormData(formulario_contato);


        /*ENVIO*/

        try {

            const resposta = await fetch(endereco_envio, {

                method: "POST",

                body: dados_formulario,

                headers: {
                    Accept: "application/json"
                }

            });


            if (resposta.ok) {

                mensagem_formulario.textContent =
                    "Mensagem enviada com sucesso! Em breve entraremos em contato.";

                mensagem_formulario.classList.add("sucesso");

                formulario_contato.reset();

            } else {

                mensagem_formulario.textContent =
                    "Não foi possível enviar a mensagem. Verifique os dados e tente novamente.";

                mensagem_formulario.classList.add("erro");

            }

        } catch (erro) {

            mensagem_formulario.textContent =
                "Não foi possível enviar a mensagem. Tente novamente ou entre em contato pelo e-mail da Kairós.";

            mensagem_formulario.classList.add("erro");

        }


        /*REATIVA O BOTÃO*/

        botao_enviar.disabled = false;
        botao_enviar.textContent = texto_original;

    });

}