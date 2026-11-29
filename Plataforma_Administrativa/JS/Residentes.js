const formulario_filtro = document.querySelector("#formulario-filtro");
const pesquisa = document.querySelector("#pesquisa-residente");
const filtro_sexo = document.querySelector("#filtro-sexo");
const filtro_faixa = document.querySelector("#filtro-faixa");
const filtro_situacao = document.querySelector("#filtro-situacao");
const limpar_filtros = document.querySelector("#limpar-filtros");

const corpo_tabela = document.querySelector("#corpo-tabela-residentes");
const area_tabela = document.querySelector("#area-tabela-residentes");
const estado_vazio = document.querySelector("#estado-residentes");
const mensagem = document.querySelector("#mensagem-residentes");

const API_RESIDENTES = "../../Backend/API/Residentes.php";


function escapar(valor) {
    const el = document.createElement("div");

    el.textContent = valor == null || valor === "" ? "—" : String(valor);

    return el.innerHTML;
}


function formatar_data(valor) {
    if (!valor) {
        return "—";
    }

    const partes = valor.split("-");

    return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : valor;
}


async function carregar_residentes() {
    mensagem.textContent = "Carregando residentes...";

    const parametros = new URLSearchParams();

    if (pesquisa.value.trim()) {
        parametros.set("busca", pesquisa.value.trim());
    }

    if (filtro_sexo.value) {
        parametros.set("sexo", filtro_sexo.value);
    }

    if (filtro_faixa.value) {
        parametros.set("faixa", filtro_faixa.value);
    }

    if (filtro_situacao.value) {
        parametros.set("status", filtro_situacao.value);
    }

    try {
        const resposta = await fetch(`${API_RESIDENTES}?${parametros.toString()}`, {
            headers: {
                "Accept": "application/json"
            },
            credentials: "same-origin"
        });

        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            throw new Error(resultado.mensagem || "Falha ao consultar residentes.");
        }

        renderizar(resultado.dados.residentes || []);

        mensagem.textContent = `${resultado.dados.residentes.length} residente(s) encontrado(s).`;

    } catch (erro) {
        corpo_tabela.innerHTML = "";
        area_tabela.hidden = true;
        estado_vazio.hidden = false;

        mensagem.textContent = erro.message || "Não foi possível conectar ao servidor.";
    }
}


function renderizar(residentes) {
    if (!residentes.length) {
        corpo_tabela.innerHTML = "";
        area_tabela.hidden = true;
        estado_vazio.hidden = false;

        return;
    }

    estado_vazio.hidden = true;
    area_tabela.hidden = false;

    corpo_tabela.innerHTML = residentes.map(function (r) {
        const contato = r.contato_principal
            ? `${escapar(r.contato_principal)}<br><small>${escapar(r.telefone_principal)}</small>`
            : "—";

        return `
            <tr>
                <td>
                    ${escapar(r.numero_prontuario)}
                </td>

                <td>
                    <strong>${escapar(r.nome_completo)}</strong>
                    <br>
                    <small>${escapar(r.cpf_formatado)}</small>
                </td>

                <td>
                    ${escapar(r.idade)} anos
                </td>

                <td>
                    ${formatar_data(r.data_entrada)}
                </td>

                <td>
                    ${contato}
                </td>

                <td>
                    <span class="etiqueta-status">
                        ${escapar(r.status)}
                    </span>
                </td>

                <td>
                    <a class="acao-ficha" href="Ficha_Residente.html?id=${encodeURIComponent(r.id_residente)}">
                        Ver ficha
                    </a>
                </td>
            </tr>
        `;
    }).join("");
}


formulario_filtro.addEventListener("submit", function (e) {
    e.preventDefault();

    carregar_residentes();
});


limpar_filtros.addEventListener("click", function () {
    window.setTimeout(carregar_residentes, 0);
});


carregar_residentes();