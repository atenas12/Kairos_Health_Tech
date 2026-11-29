const formulario_residente = document.querySelector("#formulario-residente");
const mensagem_cadastro = document.querySelector("#mensagem-cadastro");
const botao_salvar = document.querySelector("#botao-salvar-residente");
const campo_data_nascimento = document.querySelector("#data-nascimento");
const campo_data_ingresso = document.querySelector("#data-ingresso");

const API_RESIDENTES = "../../Backend/API/Residentes.php";


const hoje = new Date();

const data_local = new Date(
    hoje.getTime() - hoje.getTimezoneOffset() * 60000
).toISOString().split("T")[0];

if (campo_data_nascimento) {
    campo_data_nascimento.max = data_local;
}

if (campo_data_ingresso) {
    campo_data_ingresso.max = data_local;
}


function somente_digitos(valor) {
    return valor.replace(/\D/g, "");
}


function exibir_mensagem(texto, tipo) {
    mensagem_cadastro.textContent = texto;

    mensagem_cadastro.classList.remove(
        "mensagem-formulario--erro",
        "mensagem-formulario--sucesso"
    );

    mensagem_cadastro.classList.add(
        tipo === "sucesso"
            ? "mensagem-formulario--sucesso"
            : "mensagem-formulario--erro"
    );
}


function montar_payload() {
    const dados = new FormData(formulario_residente);

    return {
        nomeCompleto: (dados.get("nomeCompleto") || "").trim(),
        nomeSocial: (dados.get("nomeSocial") || "").trim(),
        dataNascimento: dados.get("dataNascimento") || "",
        sexo: dados.get("sexo") || "",
        cpf: somente_digitos(dados.get("cpf") || ""),
        rg: (dados.get("rg") || "").trim(),
        estadoCivil: dados.get("estadoCivil") || "",
        nacionalidade: (dados.get("nacionalidade") || "").trim(),
        naturalidade: (dados.get("naturalidade") || "").trim(),
        dataIngresso: dados.get("dataIngresso") || "",
        observacoes: (dados.get("observacoes") || "").trim(),

        endereco: {
            cep: somente_digitos(dados.get("cep") || ""),
            logradouro: (dados.get("logradouro") || "").trim(),
            numero: (dados.get("numero") || "").trim(),
            complemento: (dados.get("complemento") || "").trim(),
            bairro: (dados.get("bairro") || "").trim(),
            cidade: (dados.get("cidade") || "").trim(),
            estado: dados.get("estado") || ""
        },

        contato: {
            nomeCompleto: (dados.get("nomeContato") || "").trim(),
            grauParentesco: (dados.get("vinculoContato") || "").trim(),
            telefone: (dados.get("telefoneContato") || "").trim(),
            email: (dados.get("emailContato") || "").trim(),
            responsavelLegal: dados.get("responsavelLegal") === "on",
            contatoEmergencia: dados.get("contatoEmergencia") === "on",
            contatoPrincipal: dados.get("contatoPrincipal") === "on"
        }
    };
}


function validar_condicionais(payload) {
    const e = payload.endereco;

    const endereco_iniciado = Object.values(e).some(Boolean);

    if (endereco_iniciado && (!e.logradouro || !e.cidade || !e.estado)) {
        exibir_mensagem(
            "Ao informar o endereço, preencha logradouro, cidade e estado.",
            "erro"
        );

        return false;
    }

    const c = payload.contato;

    const contato_iniciado =
        c.nomeCompleto ||
        c.grauParentesco ||
        c.telefone ||
        c.email;

    if (contato_iniciado && (!c.nomeCompleto || !c.telefone)) {
        exibir_mensagem(
            "Ao informar um contato, preencha o nome e o telefone.",
            "erro"
        );

        return false;
    }

    if (payload.cpf && payload.cpf.length !== 11) {
        exibir_mensagem(
            "O CPF deve conter 11 dígitos.",
            "erro"
        );

        return false;
    }

    return true;
}


if (formulario_residente && mensagem_cadastro) {
    formulario_residente.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        if (!formulario_residente.reportValidity()) {
            return;
        }

        const payload = montar_payload();

        if (!validar_condicionais(payload)) {
            return;
        }

        botao_salvar.disabled = true;
        botao_salvar.textContent = "Salvando...";

        exibir_mensagem(
            "Enviando cadastro...",
            "sucesso"
        );

        try {
            const resposta = await fetch(API_RESIDENTES, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify(payload),
                credentials: "same-origin"
            });

            const resultado = await resposta.json();

            if (!resposta.ok || !resultado.sucesso) {
                throw new Error(
                    resultado.mensagem ||
                    "Não foi possível cadastrar o residente."
                );
            }

            exibir_mensagem(
                resultado.mensagem,
                "sucesso"
            );

            window.setTimeout(function () {
                window.location.href =
                    `Ficha_Residente.html?id=${encodeURIComponent(resultado.dados.id_residente)}`;
            }, 700);

        } catch (erro) {
            exibir_mensagem(
                erro.message || "Não foi possível conectar ao servidor.",
                "erro"
            );

        } finally {
            botao_salvar.disabled = false;
            botao_salvar.textContent = "Salvar cadastro";
        }
    });
}