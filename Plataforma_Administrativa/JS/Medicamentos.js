const formulario = document.querySelector("#formulario-filtros-medicamentos");
const pesquisa = document.querySelector("#pesquisa-medicamento");
const residente = document.querySelector("#residente-medicamento");
const situacao = document.querySelector("#situacao-medicamento");
const tipo = document.querySelector("#tipo-medicamento");
const limpar = document.querySelector("#limpar-filtros-medicamentos");

const corpo = document.querySelector("#corpo-tabela-medicamentos");
const areaTabela = document.querySelector("#area-tabela-medicamentos");
const estadoVazio = document.querySelector("#estado-vazio-medicamentos");
const mensagem = document.querySelector("#mensagem-medicamentos");

const API_MEDICAMENTOS = "../../Backend/API/Medicamentos.php";
const API_RESIDENTES = "../../Backend/API/Residentes.php";
const API_CATEGORIAS = "../../Backend/API/Categorias_Medicamento.php";


function escapar(valor) {
    const elemento = document.createElement("div");

    elemento.textContent = valor == null || valor === "" ? "—" : String(valor);

    return elemento.innerHTML;
}


function classeSituacao(valor) {
    const normalizado = String(valor || "").toLowerCase();

    if (normalizado === "suspenso") {
        return "etiqueta-status etiqueta-status--suspenso";
    }

    if (normalizado === "encerrado") {
        return "etiqueta-status etiqueta-status--encerrado";
    }

    return "etiqueta-status";
}


async function carregarCatalogos() {
    const [respostaResidentes, respostaCategorias] = await Promise.all([
        fetch(API_RESIDENTES, {
            credentials: "same-origin"
        }),
        fetch(API_CATEGORIAS, {
            credentials: "same-origin"
        })
    ]);

    const [dadosResidentes, dadosCategorias] = await Promise.all([
        respostaResidentes.json(),
        respostaCategorias.json()
    ]);

    if (!respostaResidentes.ok || !dadosResidentes.sucesso) {
        throw new Error(
            dadosResidentes.mensagem || "Não foi possível carregar os residentes."
        );
    }

    if (!respostaCategorias.ok || !dadosCategorias.sucesso) {
        throw new Error(
            dadosCategorias.mensagem || "Não foi possível carregar as categorias."
        );
    }

    residente.innerHTML =
        '<option value="">Todos os residentes</option>' +
        dadosResidentes.dados.residentes.map(function (item) {
            return `
                <option value="${item.id_residente}">
                    ${escapar(item.nome_completo)} (${escapar(item.numero_prontuario)})
                </option>
            `;
        }).join("");

    tipo.innerHTML =
        '<option value="">Todos os tipos</option>' +
        dadosCategorias.dados.categorias.map(function (item) {
            return `
                <option value="${item.id_categoria}">
                    ${escapar(item.nome_categoria)}
                </option>
            `;
        }).join("");
}


async function carregarMedicamentos() {
    mensagem.textContent = "Carregando medicamentos...";

    const parametros = new URLSearchParams();

    if (pesquisa.value.trim()) {
        parametros.set("busca", pesquisa.value.trim());
    }

    if (residente.value) {
        parametros.set("residente", residente.value);
    }

    if (situacao.value) {
        parametros.set("situacao", situacao.value);
    }

    if (tipo.value) {
        parametros.set("categoria", tipo.value);
    }

    try {
        const resposta = await fetch(
            `${API_MEDICAMENTOS}?${parametros.toString()}`,
            {
                credentials: "same-origin"
            }
        );

        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            throw new Error(
                resultado.mensagem || "Não foi possível consultar os medicamentos."
            );
        }

        const medicamentos = resultado.dados.medicamentos || [];

        renderizar(medicamentos);

        mensagem.textContent = `${medicamentos.length} vínculo(s) encontrado(s).`;

    } catch (erro) {
        corpo.innerHTML = "";
        areaTabela.hidden = true;
        estadoVazio.hidden = false;

        mensagem.textContent =
            erro.message || "Não foi possível conectar ao servidor.";
    }
}


function renderizar(lista) {
    if (!lista.length) {
        corpo.innerHTML = "";
        areaTabela.hidden = true;
        estadoVazio.hidden = false;

        return;
    }

    estadoVazio.hidden = true;
    areaTabela.hidden = false;

    corpo.innerHTML = lista.map(function (item) {
        const informacoesMedicamento = [
            item.categoria,
            item.concentracao,
            item.apresentacao
        ]
            .filter(function (valor) {
                return valor;
            })
            .map(escapar)
            .join(" • ");

        const viaAdministracao = item.via_administracao
            ? `
                <br>
                <small>${escapar(item.via_administracao)}</small>
            `
            : "";

        const horario = item.horario_administracao
            ? `
                <br>
                <small>${escapar(item.horario_administracao)}</small>
            `
            : "";

        return `
            <tr>
                <td class="medicamento-nome">
                    <strong>${escapar(item.nome_medicamento)}</strong>

                    ${informacoesMedicamento
                        ? `<small>${informacoesMedicamento}</small>`
                        : ""
                    }
                </td>

                <td class="residente-nome">
                    <strong>${escapar(item.residente_nome)}</strong>
                    <small>${escapar(item.numero_prontuario)}</small>
                </td>

                <td>
                    ${escapar(item.dosagem)}
                    ${viaAdministracao}
                </td>

                <td>
                    ${escapar(item.frequencia)}
                    ${horario}
                </td>

                <td>
                    <span class="${classeSituacao(item.situacao)}">
                        ${escapar(item.situacao)}
                    </span>
                </td>
            </tr>
        `;
    }).join("");
}


if (formulario) {
    formulario.addEventListener("submit", function (evento) {
        evento.preventDefault();

        carregarMedicamentos();
    });
}


if (limpar) {
    limpar.addEventListener("click", function () {
        window.setTimeout(carregarMedicamentos, 0);
    });
}


async function iniciar() {
    try {
        mensagem.textContent = "Carregando informações...";

        await carregarCatalogos();
        await carregarMedicamentos();

    } catch (erro) {
        areaTabela.hidden = true;
        estadoVazio.hidden = false;

        mensagem.textContent =
            erro.message || "Não foi possível carregar as informações.";
    }
}


iniciar();