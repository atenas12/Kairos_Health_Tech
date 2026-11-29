const form = document.querySelector("#formulario-filtros-usuarios");
const pesquisa = document.querySelector("#pesquisa-usuario");
const perfil = document.querySelector("#filtro-perfil");
const status = document.querySelector("#filtro-status");
const limpar = document.querySelector("#limpar-filtros-usuarios");
const corpo = document.querySelector("#corpo-tabela-usuarios");
const tabela = document.querySelector("#area-tabela-usuarios");
const vazio = document.querySelector("#estado-vazio-usuarios");
const mensagem = document.querySelector("#mensagem-usuarios");

const API = "../../Backend/API/Usuarios.php";
const API_PERFIS = "../../Backend/API/Perfis.php";

function esc(v) {
    const e = document.createElement("div");

    e.textContent = v == null || v === "" ? "—" : String(v);

    return e.innerHTML;
}

async function carregar_perfis() {
    const r = await fetch(API_PERFIS, {
        credentials: "same-origin"
    });

    const j = await r.json();

    if (r.ok && j.sucesso) {
        perfil.innerHTML =
            '<option value="">Todos os perfis</option>' +
            j.dados.perfis.map(p =>
                `<option value="${p.id_perfil}">${esc(p.nome_perfil)}</option>`
            ).join("");
    }
}

async function carregar() {
    mensagem.textContent = "Carregando usuários...";

    const q = new URLSearchParams();

    if (pesquisa.value.trim()) {
        q.set("busca", pesquisa.value.trim());
    }

    if (perfil.value) {
        q.set("perfil", perfil.value);
    }

    if (status.value !== "") {
        q.set("status", status.value);
    }

    try {
        const r = await fetch(`${API}?${q.toString()}`, {
            credentials: "same-origin"
        });

        const j = await r.json();

        if (!r.ok || !j.sucesso) {
            throw new Error(j.mensagem || "Falha ao consultar usuários.");
        }

        render(j.dados.usuarios);

        mensagem.textContent =
            `${j.dados.usuarios.length} usuário(s) encontrado(s).`;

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

    corpo.innerHTML = lista.map(u => `
        <tr>
            <td>
                <strong>${esc(u.nome_completo)}</strong>
                ${u.cargo ? `<span class="perfil-secundario">${esc(u.cargo)}</span>` : ""}
            </td>
            <td>${esc(u.email)}</td>
            <td>${esc(u.nome_perfil)}</td>
            <td>
                <span class="etiqueta-status ${u.status == 1 ? 'etiqueta-status--ativo' : 'etiqueta-status--inativo'}">
                    ${u.status == 1 ? 'Ativo' : 'Inativo'}
                </span>
            </td>
            <td>
                <div class="acoes-usuario">
                    <button
                        type="button"
                        class="acao-usuario"
                        data-status="${u.status == 1 ? 0 : 1}"
                        data-id="${u.id_usuario}"
                    >
                        ${u.status == 1 ? 'Inativar' : 'Ativar'}
                    </button>
                </div>
            </td>
        </tr>
    `).join("");
}

corpo.addEventListener("click", async e => {
    const b = e.target.closest("[data-id]");

    if (!b) {
        return;
    }

    b.disabled = true;

    try {
        const r = await fetch(API, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                acao: "status",
                idUsuario: Number(b.dataset.id),
                status: Number(b.dataset.status)
            }),
            credentials: "same-origin"
        });

        const j = await r.json();

        if (!r.ok || !j.sucesso) {
            throw new Error(j.mensagem);
        }

        await carregar();

    } catch (err) {
        mensagem.textContent = err.message;

    } finally {
        b.disabled = false;
    }
});

form.addEventListener("submit", e => {
    e.preventDefault();

    carregar();
});

limpar.addEventListener("click", () => {
    setTimeout(carregar, 0);
});

(async () => {
    try {
        await carregar_perfis();
    } catch (e) {
    }

    await carregar();
})();