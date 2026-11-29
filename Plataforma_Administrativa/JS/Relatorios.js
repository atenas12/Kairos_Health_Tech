const formulario = document.querySelector("#formulario-relatorio");
const tipo = document.querySelector("#tipo-relatorio");
const inicial = document.querySelector("#periodo-inicial");
const final = document.querySelector("#periodo-final");
const mensagem = document.querySelector("#mensagem-relatorio");
const area = document.querySelector("#area-resultado-relatorio");
const docs = document.querySelector("#lista-documentos");

const API = "../../Backend/API/Relatorios.php";
const TIPOS = "../../Backend/API/Tipos_Relatorio.php";


function esc(v) {
    const e = document.createElement("div");

    e.textContent = v == null || v === "" ? "—" : String(v);

    return e.innerHTML;
}


function data(v) {
    if (!v) {
        return "—";
    }

    const p = v.split("-");

    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : v;
}


async function tipos() {
    const r = await fetch(TIPOS, {
        credentials: "same-origin"
    });

    const j = await r.json();

    if (!r.ok || !j.sucesso) {
        throw new Error(j.mensagem || "Falha ao carregar relatórios.");
    }

    tipo.innerHTML =
        '<option value="">Selecione um relatório</option>' +
        j.dados.tipos.map(x =>
            `<option value="${x.escopo}">${esc(x.nome_relatorio)}</option>`
        ).join("");
}


function tabela(colunas, linhas) {
    return `
        <div class="tabela-relatorio-responsiva">
            <table class="tabela-relatorio">
                <thead>
                    <tr>
                        ${colunas.map(c => `<th>${esc(c)}</th>`).join("")}
                    </tr>
                </thead>

                <tbody>
                    ${linhas.map(l => `
                        <tr>
                            ${l.map(v => `<td>${v}</td>`).join("")}
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}


function render(j) {
    const t = j.tipo;
    const d = j.resultados || [];

    if (!d.length) {
        area.innerHTML = `
            <div class="estado-vazio">
                <div class="estado-vazio__simbolo">—</div>
                <h3>Nenhum resultado encontrado</h3>
                <p>Não existem dados para os parâmetros informados.</p>
            </div>
        `;

        return;
    }

    if (t === "residentes") {
        area.innerHTML = tabela(
            ["Prontuário", "Residente", "Nascimento", "Ingresso", "Situação"],
            d.map(x => [
                esc(x.numero_prontuario),
                esc(x.nome_completo),
                data(x.data_nascimento),
                data(x.data_entrada),
                esc(x.status)
            ])
        );

    } else if (t === "cuidados") {
        area.innerHTML = tabela(
            ["Data/hora", "Residente", "Tipo", "Responsável", "Detalhes"],
            d.map(x => [
                esc(x.data_hora_registro),
                esc(x.residente),
                esc(x.tipo),
                esc(x.responsavel),
                esc(x.detalhes)
            ])
        );

    } else if (t === "medicamentos") {
        area.innerHTML = tabela(
            ["Data/hora", "Residente", "Medicamento", "Responsável", "Situação"],
            d.map(x => [
                esc(x.data_hora),
                esc(x.residente),
                esc(x.medicamento),
                esc(x.responsavel),
                esc(x.status)
            ])
        );

    } else if (t === "usuarios") {
        area.innerHTML = tabela(
            ["Nome", "E-mail", "Perfil", "Situação", "Cadastro"],
            d.map(x => [
                esc(x.nome_completo),
                esc(x.email),
                esc(x.nome_perfil),
                x.status == 1 ? "Ativo" : "Inativo",
                data(x.data_cadastro)
            ])
        );
    }
}


async function documentos() {
    try {
        const r = await fetch(`${API}?acao=documentos`, {
            credentials: "same-origin"
        });

        const j = await r.json();

        if (!r.ok || !j.sucesso) {
            throw new Error();
        }

        const l = j.dados.documentos || [];

        docs.innerHTML = l.length
            ? l.map(x => `
                <a
                    class="documento-relatorio"
                    href="${esc(x.caminho_arquivo)}"
                    target="_blank"
                    rel="noopener"
                >
                    <strong>${esc(x.nome_arquivo)}</strong>
                    <span>
                        ${esc(x.nome_relatorio)} • ${esc(x.formato)} • ${esc(x.data_geracao)}
                    </span>
                </a>
            `).join("")
            : `
                <div class="estado-documentos">
                    <span>—</span>
                    <p>Nenhum documento disponível.</p>
                </div>
            `;

    } catch (e) {
        docs.innerHTML = `
            <div class="estado-documentos">
                <span>!</span>
                <p>Não foi possível carregar os documentos.</p>
            </div>
        `;
    }
}


formulario.addEventListener("submit", async e => {
    e.preventDefault();

    if (!tipo.value) {
        tipo.focus();
        mensagem.textContent = "Selecione o tipo de relatório para continuar.";

        return;
    }

    if (inicial.value && final.value && inicial.value > final.value) {
        mensagem.textContent = "A data inicial não pode ser posterior à data final.";

        return;
    }

    mensagem.textContent = "Consultando...";

    const q = new URLSearchParams({
        tipo: tipo.value
    });

    if (inicial.value) {
        q.set("dataInicial", inicial.value);
    }

    if (final.value) {
        q.set("dataFinal", final.value);
    }

    try {
        const r = await fetch(`${API}?${q}`, {
            credentials: "same-origin"
        });

        const j = await r.json();

        if (!r.ok || !j.sucesso) {
            throw new Error(j.mensagem || "Não foi possível consultar o relatório.");
        }

        render(j.dados);

        mensagem.textContent =
            `${j.dados.resultados.length} registro(s) encontrado(s).`;

    } catch (err) {
        mensagem.textContent = err.message;
    }
});


formulario.addEventListener("reset", () => {
    setTimeout(() => {
        mensagem.textContent = "";

        area.innerHTML = `
            <div class="estado-vazio">
                <div class="estado-vazio__simbolo">—</div>
                <h3>Nenhum relatório consultado</h3>
                <p>Selecione o tipo de relatório e, se desejar, um período.</p>
            </div>
        `;
    }, 0);
});


(async () => {
    try {
        await tipos();
    } catch (e) {
        mensagem.textContent = e.message;
    }

    await documentos();
})();