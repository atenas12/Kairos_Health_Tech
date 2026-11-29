const formulario = document.querySelector("#formulario-configuracoes");
const mensagem = document.querySelector("#mensagem-configuracoes");
const botaoSalvar = formulario?.querySelector('button[type="submit"]');

const API = "../../Backend/API/configuracoes.php";

const campos = {
    nomeInstituicao: document.querySelector("#nome-instituicao"),
    cnpj: document.querySelector("#documento-instituicao"),
    emailInstitucional: document.querySelector("#email-instituicao"),
    endereco: document.querySelector("#endereco-instituicao"),
    modoEscuro: document.querySelector("#modo-escuro"),
    textoAmpliado: document.querySelector("#texto-ampliado"),
    reduzirAnimacoes: document.querySelector("#reduzir-animacoes"),
    tamanhoSenha: document.querySelector("#tamanho-senha"),
    tempoInatividade: document.querySelector("#tempo-inatividade"),
    exigirLetras: document.querySelector("#exigir-letras"),
    exigirNumeros: document.querySelector("#exigir-numeros"),
    exigirEspeciais: document.querySelector("#exigir-especiais"),
    itensPorPagina: document.querySelector("#itens-pagina"),
    backupAutomatico: document.querySelector("#backup-automatico"),
    frequenciaBackup: document.querySelector("#frequencia-backup")
};


function mostrarMensagem(texto, tipo = "sucesso") {
    mensagem.textContent = texto;

    mensagem.classList.remove(
        "mensagem-configuracoes--erro",
        "mensagem-configuracoes--sucesso"
    );

    mensagem.classList.add(
        tipo === "erro"
            ? "mensagem-configuracoes--erro"
            : "mensagem-configuracoes--sucesso"
    );
}


function aplicarPreferenciasVisuais() {
    document.body.classList.toggle("modo-escuro", campos.modoEscuro.checked);
    document.body.classList.toggle("texto-ampliado", campos.textoAmpliado.checked);
    document.body.classList.toggle("reduzir-animacoes", campos.reduzirAnimacoes.checked);
}


function atualizarFrequenciaBackup() {
    campos.frequenciaBackup.disabled = !campos.backupAutomatico.checked;

    if (!campos.backupAutomatico.checked) {
        campos.frequenciaBackup.value = "";
    }
}


[
    campos.modoEscuro,
    campos.textoAmpliado,
    campos.reduzirAnimacoes
].forEach(controle => {
    controle?.addEventListener("change", aplicarPreferenciasVisuais);
});

campos.backupAutomatico?.addEventListener(
    "change",
    atualizarFrequenciaBackup
);


function preencher(dados) {
    const instituicao = dados.instituicao || {};
    const preferencia = dados.preferencia || {};
    const seguranca = dados.seguranca || {};
    const sistema = dados.sistema || {};

    campos.nomeInstituicao.value =
        instituicao.nome_fantasia || instituicao.razao_social || "";

    campos.cnpj.value = instituicao.cnpj || "";
    campos.emailInstitucional.value = instituicao.email || "";
    campos.endereco.value = instituicao.endereco_completo || "";

    campos.modoEscuro.checked =
        String(preferencia.tema || "").toLowerCase() === "escuro";

    campos.textoAmpliado.checked =
        String(preferencia.tamanho_fonte || "").toLowerCase() === "ampliado";

    campos.reduzirAnimacoes.checked =
        Number(preferencia.reduzir_animacoes || 0) === 1;

    campos.itensPorPagina.value =
        preferencia.itens_por_pagina || "10";

    campos.tamanhoSenha.value =
        seguranca.tamanho_minimo_senha || "8";

    campos.tempoInatividade.value =
        seguranca.tempo_inatividade_minutos || "15";

    campos.exigirLetras.checked =
        Number(seguranca.exigir_maiusculas_minusculas || 0) === 1;

    campos.exigirNumeros.checked =
        Number(seguranca.exigir_numeros || 0) === 1;

    campos.exigirEspeciais.checked =
        Number(seguranca.exigir_caracteres_especiais || 0) === 1;

    campos.backupAutomatico.checked =
        Number(sistema.backup_automatico || 0) === 1;

    campos.frequenciaBackup.value =
        sistema.frequencia_backup || "";

    aplicarPreferenciasVisuais();
    atualizarFrequenciaBackup();
}


function montarPayload() {
    return {
        instituicao: {
            nomeInstituicao: campos.nomeInstituicao.value.trim(),
            cnpj: campos.cnpj.value.replace(/\D/g, ""),
            emailInstitucional: campos.emailInstitucional.value.trim(),
            endereco: campos.endereco.value.trim()
        },

        preferencia: {
            tema: campos.modoEscuro.checked ? "Escuro" : "Claro",
            tamanhoFonte: campos.textoAmpliado.checked ? "Ampliado" : "Normal",
            reduzirAnimacoes: campos.reduzirAnimacoes.checked,
            acessibilidadeAtiva:
                campos.textoAmpliado.checked || campos.reduzirAnimacoes.checked,
            itensPorPagina: Number(campos.itensPorPagina.value || 10)
        },

        seguranca: {
            tamanhoMinimoSenha: Number(campos.tamanhoSenha.value || 8),
            tempoInatividadeMinutos: Number(campos.tempoInatividade.value || 15),
            exigirMaiusculasMinusculas: campos.exigirLetras.checked,
            exigirNumeros: campos.exigirNumeros.checked,
            exigirCaracteresEspeciais: campos.exigirEspeciais.checked
        },

        sistema: {
            backupAutomatico: campos.backupAutomatico.checked,
            frequenciaBackup:
                campos.backupAutomatico.checked
                    ? campos.frequenciaBackup.value
                    : ""
        }
    };
}


async function carregar() {
    mostrarMensagem("Carregando configurações...");

    try {
        const resposta = await fetch(API, {
            credentials: "same-origin"
        });

        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            throw new Error(
                resultado.mensagem ||
                "Não foi possível carregar as configurações."
            );
        }

        preencher(resultado.dados);

        mostrarMensagem("");

    } catch (erro) {
        mostrarMensagem(
            erro.message || "Não foi possível conectar ao servidor.",
            "erro"
        );
    }
}


formulario?.addEventListener("submit", async evento => {
    evento.preventDefault();

    if (!formulario.reportValidity()) {
        return;
    }

    if (campos.backupAutomatico.checked && !campos.frequenciaBackup.value) {
        campos.frequenciaBackup.focus();

        mostrarMensagem(
            "Selecione a frequência do backup automático.",
            "erro"
        );

        return;
    }

    botaoSalvar.disabled = true;
    botaoSalvar.textContent = "Salvando...";

    try {
        const resposta = await fetch(API, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify(montarPayload()),
            credentials: "same-origin"
        });

        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            throw new Error(
                resultado.mensagem ||
                "Não foi possível salvar as configurações."
            );
        }

        mostrarMensagem(resultado.mensagem, "sucesso");

    } catch (erro) {
        mostrarMensagem(
            erro.message || "Não foi possível conectar ao servidor.",
            "erro"
        );

    } finally {
        botaoSalvar.disabled = false;
        botaoSalvar.textContent = "Salvar preferências";
    }
});


carregar();