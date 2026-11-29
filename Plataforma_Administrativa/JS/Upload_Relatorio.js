const formulario_upload_relatorio =
    document.querySelector("#formulario-upload-relatorio");

const tipo_documento_upload =
    document.querySelector("#tipo-documento-upload");

const arquivo_documento =
    document.querySelector("#arquivo-documento");

const mensagem_upload =
    document.querySelector("#mensagem-upload-relatorio");

const botao_upload =
    document.querySelector("#enviar-documento");


const API_UPLOAD_RELATORIO =
    "../../Backend/API/Upload_Relatorio.php";


/*MENSAGEM DO UPLOAD*/

function exibir_mensagem_upload(
    texto,
    tipo
) {

    mensagem_upload.textContent =
        texto;


    mensagem_upload.classList.remove(
        "mensagem-upload--erro",
        "mensagem-upload--sucesso"
    );


    mensagem_upload.classList.add(
        tipo === "sucesso"
            ? "mensagem-upload--sucesso"
            : "mensagem-upload--erro"
    );

}


/*UPLOAD DO DOCUMENTO*/

if (formulario_upload_relatorio) {

    formulario_upload_relatorio.addEventListener(
        "submit",
        async function (evento) {

            evento.preventDefault();


            /*TIPO DO DOCUMENTO*/

            if (!tipo_documento_upload.value) {

                tipo_documento_upload.focus();


                exibir_mensagem_upload(
                    "Selecione o tipo do documento.",
                    "erro"
                );


                return;

            }


            /*ARQUIVO*/

            const arquivo =
                arquivo_documento.files[0];


            if (!arquivo) {

                arquivo_documento.focus();


                exibir_mensagem_upload(
                    "Selecione um arquivo para enviar.",
                    "erro"
                );


                return;

            }


            /*TAMANHO MÁXIMO*/

            const tamanho_maximo =
                5 * 1024 * 1024;


            if (arquivo.size > tamanho_maximo) {

                exibir_mensagem_upload(
                    "O arquivo deve possuir no máximo 5 MB.",
                    "erro"
                );


                return;

            }


            /*FORMATOS PERMITIDOS*/

            const tipos_permitidos = [

                "application/pdf",
                "image/jpeg",
                "image/png"

            ];


            if (
                !tipos_permitidos.includes(
                    arquivo.type
                )
            ) {

                exibir_mensagem_upload(
                    "Formato não permitido. Envie PDF, JPG, JPEG ou PNG.",
                    "erro"
                );


                return;

            }


            /*DADOS*/

            const dados =
                new FormData();


            dados.append(
                "idTipoRelatorio",
                tipo_documento_upload.value
            );


            dados.append(
                "arquivo",
                arquivo
            );


            /*ESTADO DE ENVIO*/

            botao_upload.disabled =
                true;


            botao_upload.textContent =
                "Enviando...";


            exibir_mensagem_upload(
                "Enviando documento...",
                "sucesso"
            );


            try {

                const resposta =
                    await fetch(
                        API_UPLOAD_RELATORIO,
                        {
                            method: "POST",
                            body: dados,
                            credentials: "same-origin"
                        }
                    );


                /*
                 * PRIMEIRO LÊ COMO TEXTO PARA
                 * EVITAR ERRO DE JSON SEM EXPLICAÇÃO.
                 */

                const texto =
                    await resposta.text();


                let resultado;


                try {

                    resultado =
                        JSON.parse(texto);

                } catch (erro_json) {

                    console.error(
                        "Resposta recebida:",
                        texto
                    );


                    throw new Error(
                        "O servidor não retornou uma resposta válida."
                    );

                }


                if (
                    !resposta.ok ||
                    !resultado.sucesso
                ) {

                    throw new Error(
                        resultado.mensagem ||
                        "Não foi possível enviar o documento."
                    );

                }


                formulario_upload_relatorio.reset();


                exibir_mensagem_upload(
                    resultado.mensagem,
                    "sucesso"
                );


                /*
                 * ATUALIZA A LISTAGEM
                 * SEM RECARREGAR A PÁGINA.
                 */

                if (
                    typeof carregar_documentos ===
                    "function"
                ) {

                    await carregar_documentos();

                }


            } catch (erro) {

                exibir_mensagem_upload(
                    erro.message ||
                    "Não foi possível conectar ao servidor.",
                    "erro"
                );


            } finally {

                botao_upload.disabled =
                    false;


                botao_upload.textContent =
                    "Enviar documento";

            }

        }
    );

}