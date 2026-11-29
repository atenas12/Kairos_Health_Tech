const API_FICHA = "../../Backend/API/Ficha_Residente.php";

const parametros = new URLSearchParams(window.location.search);
const id_residente = parametros.get("id");

const mensagem_ficha = document.querySelector("#mensagem-ficha");
const nome_ficha = document.querySelector("#nome-residente-ficha");
const resumo_ficha = document.querySelector("#resumo-residente-ficha");

const abas = [...document.querySelectorAll(".aba-ficha")];
const paineis = [...document.querySelectorAll('[role="tabpanel"]')];


function escapar(valor) {
    const el = document.createElement("div");

    el.textContent = valor == null || valor === "" ? "—" : String(valor);

    return el.innerHTML;
}


function data_br(valor) {
    if (!valor) {
        return "—";
    }

    const p = valor.split("-");

    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : valor;
}


function detalhe(rotulo, valor) {
    return `
        <dl class="detalhe">
            <dt>${escapar(rotulo)}</dt>
            <dd>${escapar(valor)}</dd>
        </dl>
    `;
}


function lista(itens, montar) {
    return itens && itens.length
        ? `<div class="lista-ficha">${itens.map(montar).join("")}</div>`
        : '<p class="vazio-secao">Nenhuma informação cadastrada.</p>';
}


//ABAS DA FICHA
abas.forEach(function (aba) {
    aba.addEventListener("click", function () {
        abas.forEach(a => {
            a.classList.remove("aba-ficha--ativa");
            a.setAttribute("aria-selected", "false");
        });

        paineis.forEach(p => {
            p.hidden = true;
        });

        aba.classList.add("aba-ficha--ativa");
        aba.setAttribute("aria-selected", "true");

        document.querySelector(`#${aba.getAttribute("aria-controls")}`).hidden = false;
    });
});


//PREENCHER FICHA
function preencher(d) {
    const r = d.residente;

    nome_ficha.textContent = r.nome_completo;
    resumo_ficha.textContent = `Prontuário ${r.numero_prontuario} • ${r.status}`;

    document.querySelector("#dados-gerais-residente").innerHTML = [
        detalhe("Nome social", r.nome_social),
        detalhe("Nascimento", data_br(r.data_nascimento)),
        detalhe("Idade", `${r.idade} anos`),
        detalhe("Sexo", r.sexo),
        detalhe("CPF", r.cpf_formatado),
        detalhe("RG", r.rg),
        detalhe("Estado civil", r.estado_civil),
        detalhe("Nacionalidade", r.nacionalidade),
        detalhe("Naturalidade", r.naturalidade),
        detalhe("Ingresso", data_br(r.data_entrada)),
        detalhe("Situação", r.status),
        detalhe("Observações", r.observacoes)
    ].join("");

    const e = d.endereco;

    document.querySelector("#endereco-residente").innerHTML = e
        ? [
            detalhe("CEP", e.cep),
            detalhe("Logradouro", e.logradouro),
            detalhe("Número", e.numero),
            detalhe("Complemento", e.complemento),
            detalhe("Bairro", e.bairro),
            detalhe("Cidade/UF", `${e.cidade} / ${e.estado}`)
        ].join("")
        : '<p class="vazio-secao">Nenhum endereço cadastrado.</p>';

    const s = d.saude;

    document.querySelector("#informacoes-saude").innerHTML = s
        ? [
            detalhe("Tipo sanguíneo", s.tipo_sanguineo),
            detalhe("Mobilidade", s.mobilidade),
            detalhe("Alimentação", s.tipo_alimentacao),
            detalhe("Restrições", s.restricoes_alimentares),
            detalhe("Alergias", s.situacao_alergias),
            detalhe("Observações", s.observacoes_gerais)
        ].join("")
        : '<p class="vazio-secao">Nenhuma informação geral de saúde cadastrada.</p>';

    document.querySelector("#medidas-residente").innerHTML = lista(
        d.medidas,
        x => `
            <div class="item-ficha">
                <strong>${data_br(x.data_medicao)}</strong>
                <p>
                    Peso: ${escapar(x.peso_kg)} kg •
                    Altura: ${escapar(x.altura_m)} m
                </p>
            </div>
        `
    );

    document.querySelector("#alergias-residente").innerHTML = lista(
        d.alergias,
        x => `
            <div class="item-ficha">
                <strong>${escapar(x.nome_alergeno)}</strong>
                <p>
                    ${escapar(x.tipo_alergia)} •
                    Gravidade: ${escapar(x.gravidade)} •
                    ${escapar(x.reacao)}
                </p>
            </div>
        `
    );

    document.querySelector("#condicoes-residente").innerHTML = lista(
        d.condicoes,
        x => `
            <div class="item-ficha">
                <strong>${escapar(x.nome_condicao)}</strong>
                <p>
                    ${escapar(x.status)} •
                    ${escapar(x.descricao)}
                </p>
            </div>
        `
    );

    document.querySelector("#contatos-residente").innerHTML = lista(
        d.contatos,
        x => `
            <div class="item-ficha">
                <strong>
                    ${escapar(x.nome_completo)} •
                    ${escapar(x.grau_parentesco)}
                </strong>

                <p>
                    ${escapar(x.telefone_principal)} •
                    ${escapar(x.email)}
                    ${x.responsavel_legal == 1 ? " • Responsável legal" : ""}
                </p>
            </div>
        `
    );

    document.querySelector("#medicamentos-residente").innerHTML = lista(
        d.medicamentos,
        x => `
            <div class="item-ficha">
                <strong>
                    ${escapar(x.nome_medicamento)}
                    ${escapar(x.concentracao)}
                </strong>

                <p>
                    ${escapar(x.dosagem)} •
                    ${escapar(x.frequencia)} •
                    ${escapar(x.situacao)}
                </p>
            </div>
        `
    );

    document.querySelector("#registros-residente").innerHTML = lista(
        d.registros,
        x => `
            <div class="item-ficha">
                <strong>
                    ${escapar(x.nome_tipo)} •
                    ${escapar(x.nome_usuario)}
                </strong>

                <p>
                    ${escapar(x.data_hora_registro)} •
                    ${escapar(x.detalhes)}
                </p>
            </div>
        `
    );

    document.querySelector("#documentos-residente").innerHTML = lista(
        d.documentos,
        x => `
            <div class="item-ficha">
                <strong>${escapar(x.nome_arquivo)}</strong>
                <p>
                    ${escapar(x.nome_tipo)} •
                    ${escapar(x.data_upload)}
                </p>
            </div>
        `
    );
}


//CARREGAR FICHA
(async function carregar() {
    if (!id_residente || !/^\d+$/.test(id_residente)) {
        mensagem_ficha.textContent = "Residente não informado.";

        return;
    }

    try {
        const resposta = await fetch(
            `${API_FICHA}?id=${encodeURIComponent(id_residente)}`,
            {
                headers: {
                    "Accept": "application/json"
                },
                credentials: "same-origin"
            }
        );

        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            throw new Error(
                resultado.mensagem || "Não foi possível carregar a ficha."
            );
        }

        preencher(resultado.dados);

        mensagem_ficha.textContent = "";

    } catch (erro) {
        mensagem_ficha.textContent = erro.message;
        nome_ficha.textContent = "Ficha indisponível";
        resumo_ficha.textContent =
            "Volte à relação de residentes e tente novamente.";
    }
})();