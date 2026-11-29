const formulario = document.querySelector("#formulario-filtros-registros");
const residente = document.querySelector("#filtro-residente");
const tipo = document.querySelector("#filtro-tipo-registro");
const data_inicial = document.querySelector("#data-inicial");
const data_final = document.querySelector("#data-final");
const limpar = document.querySelector("#limpar-filtros-registros");
const corpo = document.querySelector("#corpo-tabela-registros");
const tabela = document.querySelector("#area-tabela-registros");
const vazio = document.querySelector("#estado-vazio-registros");
const mensagem = document.querySelector("#mensagem-registros");

const API = "../../Backend/API/Registros.php";
const API_RESIDENTES = "../../Backend/API/Residentes.php";
const API_TIPOS = "../../Backend/API/Tipos_Registro.php";


function esc(v) {
    const e = document.createElement("div");

    e.textContent = v == null || v === "" ? "—" : String(v);

    return e.innerHTML;
}


function dataHora(v) {
    if (!v) {
        return "—";
    }

    const d = new Date(v.replace(" ", "T"));

    return Number.isNaN(d.getTime())
        ? esc(v)
        : d.toLocaleString("pt-BR", {
            dateStyle: "short",
            timeStyle: "short"
        });
}


async function catalogos() {
    const [rr, rt] = await Promise.all([
        fetch(API_RESIDENTES, {
            credentials: "same-origin"
        }),
        fetch(API_TIPOS, {
            credentials: "same-origin"
        })
    ]);

    const [jr, jt] = await Promise.all([
        rr.json(),
        rt.json()
    ]);

    if (!rr.ok || !jr.sucesso) {
        throw new Error(jr.mensagem || "Não foi possível carregar residentes.");
    }

    if (!rt.ok || !jt.sucesso) {
        throw new Error(jt.mensagem || "Não foi possível carregar tipos de registro.");
    }

    residente.innerHTML =
        '<option value="">Todos os residentes</option>' +
        jr.dados.residentes.map(r =>
            `<option value="${r.id_residente}">${esc(r.nome_completo)} (${esc(r.numero_prontuario)})</option>`
        ).join("");

    tipo.innerHTML =
        '<option value="">Todos os tipos</option>' +
        jt.dados.tipos.map(t =>
            `<option value="${t.id_tipo_registro}">${esc(t.nome_tipo)}</option>`
        ).join("");
}


async function carregar() {
    mensagem.textContent = "Carregando registros...";

    const q = new URLSearchParams();

    if (residente.value) {
        q.set("residente", residente.value);
    }

    if (tipo.value) {
        q.set("tipo", tipo.value);
    }

    if (data_inicial.value) {
        q.set("dataInicial", data_inicial.value);
    }

    if (data_final.value) {
        q.set("dataFinal", data_final.value);
    }

    if (data_inicial.value && data_final.value && data_inicial.value > data_final.value) {
        mensagem.textContent = "A data inicial não pode ser posterior à data final.";

        return;
    }

    try {
        const r = await fetch(`${API}?${q.toString()}`, {
            credentials: "same-origin"
        });

        const j = await r.json();

        if (!r.ok || !j.sucesso) {
            throw new Error(j.mensagem || "Não foi possível consultar os registros.");
        }

        render(j.dados.registros);

        mensagem.textContent = `${j.dados.registros.length} registro(s) encontrado(s).`;

    } catch (e) {
        corpo.innerHTML = "";
        tabela.hidden = true;
        vazio.hidden = false;
        mensagem.textContent = e.message;
    }
}


function render(lista) {
    if (!lista.length) {
        corpo.innerHTML = "";
        tabela.hidden = true;
        vazio.hidden = false;

        return;
    }

    vazio.hidden = true;
    tabela.hidden = false;

    corpo.innerHTML = lista.map(x => `
        <tr>
            <td>
                ${dataHora(x.data_hora_registro)}
            </td>

            <td>
                <strong>${esc(x.residente_nome)}</strong>
                <br>
                <small>${esc(x.numero_prontuario)}</small>
            </td>

            <td>
                ${esc(x.nome_tipo)}
            </td>

            <td class="registro-responsavel">
                <strong>${esc(x.usuario_nome)}</strong>
                <small>${esc(x.nome_perfil)}</small>
            </td>

            <td class="detalhes-registro">
                ${esc(x.detalhes)}
            </td>
        </tr>
    `).join("");
}


formulario.addEventListener("submit", e => {
    e.preventDefault();

    carregar();
});


limpar.addEventListener("click", () => {
    setTimeout(carregar, 0);
});


(async () => {
    try {
        await catalogos();
        await carregar();

    } catch (e) {
        mensagem.textContent = e.message;
    }
})();