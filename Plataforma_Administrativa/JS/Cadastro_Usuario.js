const formulario_usuario = document.querySelector("#formulario-usuario");
const etapas_conteudo = [...document.querySelectorAll(".etapa-conteudo")];
const indicadores_etapas = [...document.querySelectorAll(".etapa")];
const botao_avancar = document.querySelector("#avancar-etapa");
const botao_voltar = document.querySelector("#voltar-etapa");
const botao_concluir = document.querySelector("#concluir-cadastro");
const mensagem_cadastro = document.querySelector("#mensagem-cadastro-usuario");
const campo_perfil = document.querySelector("#perfil-usuario");
const grupo_cargo = document.querySelector("#grupo-cargo");
const campo_cargo = document.querySelector("#cargo-usuario");
const grupo_conselho = document.querySelector("#grupo-conselho");
const campo_conselho = document.querySelector("#registro-conselho");
const caixa_credencial = document.querySelector("#credencial-temporaria");
const senha_temporaria = document.querySelector("#senha-temporaria-gerada");
const copiar_senha = document.querySelector("#copiar-senha-temporaria");

const API_USUARIOS = "../../Backend/API/Usuarios.php";
const API_PERFIS = "../../Backend/API/Perfis.php";
const API_CARGOS = "../../Backend/API/Cargos.php";

let etapa_atual = 1;


function mensagem(texto, tipo = "erro") {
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


function atualizar_etapa() {
    etapas_conteudo.forEach(e => {
        e.hidden = Number(e.dataset.etapa) !== etapa_atual;
    });

    indicadores_etapas.forEach(i => {
        const n = Number(i.dataset.indicador);

        i.classList.toggle("etapa--ativa", n === etapa_atual);
        i.classList.toggle("etapa--concluida", n < etapa_atual);
    });

    botao_voltar.hidden = etapa_atual === 1;
    botao_avancar.hidden = etapa_atual === 3;
    botao_concluir.hidden = etapa_atual !== 3;

    mensagem("");
}


function perfil_selecionado() {
    return campo_perfil.options[campo_perfil.selectedIndex] || null;
}


function atualizar_campos_profissionais() {
    const opt = perfil_selecionado();
    const funcionario = opt && opt.dataset.tipo === "funcionario";

    grupo_cargo.hidden = !funcionario;
    campo_cargo.required = funcionario;

    const cargoOpt = campo_cargo.options[campo_cargo.selectedIndex];

    const exige =
        funcionario &&
        cargoOpt &&
        cargoOpt.dataset.exigeRegistro === "1";

    grupo_conselho.hidden = !exige;
    campo_conselho.required = exige;

    if (!funcionario) {
        campo_cargo.value = "";
        campo_conselho.value = "";

    } else if (!exige) {
        campo_conselho.value = "";
    }
}


function validar_etapa(numero) {
    const secao = document.querySelector(`[data-etapa="${numero}"]`);

    if (!secao) {
        return false;
    }

    for (const campo of secao.querySelectorAll("input[required],select[required]")) {
        if (!campo.checkValidity()) {
            campo.reportValidity();
            campo.focus();

            return false;
        }
    }

    return true;
}


function atualizar_resumo() {
    const mapa = {
        nome: document.querySelector("#nome-usuario").value.trim(),
        email: document.querySelector("#email-usuario").value.trim(),

        telefone:
            document.querySelector("#telefone-usuario").value.trim() ||
            "Não informado",

        perfil:
            perfil_selecionado()?.text ||
            "—",

        cargo:
            campo_cargo.value
                ? campo_cargo.options[campo_cargo.selectedIndex].text
                : "Não se aplica",

        conselho:
            campo_conselho.value.trim() ||
            "Não informado"
    };

    Object.entries(mapa).forEach(([k, v]) => {
        const d = document.querySelector(`[data-resumo="${k}"]`);

        if (d) {
            d.textContent = v;
        }
    });
}


async function carregar_catalogos() {
    try {
        const [rp, rc] = await Promise.all([
            fetch(API_PERFIS, {
                credentials: "same-origin"
            }),

            fetch(API_CARGOS, {
                credentials: "same-origin"
            })
        ]);

        const [perfis, cargos] = await Promise.all([
            rp.json(),
            rc.json()
        ]);

        if (!rp.ok || !perfis.sucesso) {
            throw new Error(
                perfis.mensagem || "Falha ao carregar perfis."
            );
        }

        if (!rc.ok || !cargos.sucesso) {
            throw new Error(
                cargos.mensagem || "Falha ao carregar cargos."
            );
        }

        campo_perfil.innerHTML =
            '<option value="">Selecione um perfil</option>' +
            perfis.dados.perfis.map(p => `
                <option
                    value="${p.id_perfil}"
                    data-tipo="${p.tipo_usuario}"
                >
                    ${p.nome_perfil}
                </option>
            `).join("");

        campo_cargo.innerHTML =
            '<option value="">Selecione o cargo</option>' +
            cargos.dados.cargos.map(c => `
                <option
                    value="${c.id_cargo}"
                    data-exige-registro="${c.exige_registro_profissional}"
                >
                    ${c.nome_cargo}
                </option>
            `).join("");

    } catch (e) {
        mensagem(e.message);
        botao_avancar.disabled = true;
    }
}


function payload() {
    return {
        nomeCompleto: document.querySelector("#nome-usuario").value.trim(),
        email: document.querySelector("#email-usuario").value.trim(),
        telefone: document.querySelector("#telefone-usuario").value.trim(),
        idPerfil: Number(campo_perfil.value),

        idCargo:
            campo_cargo.value
                ? Number(campo_cargo.value)
                : null,

        registroConselho: campo_conselho.value.trim()
    };
}


campo_perfil.addEventListener(
    "change",
    atualizar_campos_profissionais
);

campo_cargo.addEventListener(
    "change",
    atualizar_campos_profissionais
);


botao_avancar.addEventListener("click", () => {
    if (!validar_etapa(etapa_atual)) {
        return;
    }

    if (etapa_atual === 2) {
        atualizar_resumo();
    }

    etapa_atual = Math.min(3, etapa_atual + 1);

    atualizar_etapa();
});


botao_voltar.addEventListener("click", () => {
    etapa_atual = Math.max(1, etapa_atual - 1);

    atualizar_etapa();
});


formulario_usuario.addEventListener("submit", async e => {
    e.preventDefault();

    if (!validar_etapa(1) || !validar_etapa(2)) {
        return;
    }

    atualizar_resumo();

    botao_concluir.disabled = true;
    botao_concluir.textContent = "Cadastrando...";
    caixa_credencial.hidden = true;

    try {
        const r = await fetch(API_USUARIOS, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify(payload()),
            credentials: "same-origin"
        });

        const j = await r.json();

        if (!r.ok || !j.sucesso) {
            throw new Error(
                j.mensagem || "Não foi possível cadastrar o usuário."
            );
        }

        mensagem(j.mensagem, "sucesso");

        senha_temporaria.textContent = j.dados.senha_temporaria;
        caixa_credencial.hidden = false;
        botao_concluir.hidden = true;

    } catch (err) {
        mensagem(err.message);

    } finally {
        botao_concluir.disabled = false;
        botao_concluir.textContent = "Concluir cadastro";
    }
});


copiar_senha.addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(
            senha_temporaria.textContent
        );

        copiar_senha.textContent = "Copiado";

        setTimeout(() => {
            copiar_senha.textContent = "Copiar senha";
        }, 1200);

    } catch (e) {
        mensagem("Copie a senha temporária manualmente.");
    }
});


carregar_catalogos();
atualizar_etapa();