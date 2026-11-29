const elemento_data_atual = document.querySelector("#data-atual");
const titulo_boas_vindas = document.querySelector("#titulo-boas-vindas");
const total_residentes = document.querySelector("#total-residentes");
const novos_cadastros = document.querySelector("#novos-cadastros");
const usuarios_ativos = document.querySelector("#usuarios-ativos");
const registros_hoje = document.querySelector("#registros-hoje");
const resumo_genero = document.querySelector("#resumo-genero");
const resumo_idades = document.querySelector("#resumo-idades");
const mensagem_painel = document.querySelector("#mensagem-painel");

const API_PAINEL = "../../Backend/API/Painel_Principal.php";


if (elemento_data_atual) {
    const data_atual = new Date();

    const data_formatada = new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).format(data_atual);

    const ano = data_atual.getFullYear();
    const mes = String(data_atual.getMonth() + 1).padStart(2, "0");
    const dia = String(data_atual.getDate()).padStart(2, "0");

    elemento_data_atual.dateTime = `${ano}-${mes}-${dia}`;
    elemento_data_atual.textContent =
        data_formatada.charAt(0).toUpperCase() + data_formatada.slice(1);
}


function escapar(valor) {
    const elemento = document.createElement("div");

    elemento.textContent =
        valor == null || valor === "" ? "Não informado" : String(valor);

    return elemento.innerHTML;
}


function distribuicao(container, itens) {
    if (!itens || !itens.length) {
        container.innerHTML = "<p>Nenhum dado disponível.</p>";

        return;
    }

    const maior = Math.max(
        ...itens.map(item => Number(item.total) || 0),
        1
    );

    container.innerHTML = `
        <div class="resumo-distribuicao">
            ${itens.map(item => {
                const total = Number(item.total) || 0;
                const percentual = Math.round((total / maior) * 100);

                return `
                    <div class="resumo-distribuicao__linha">
                        <span>${escapar(item.rotulo)}</span>

                        <span class="resumo-distribuicao__barra">
                            <span
                                class="resumo-distribuicao__preenchimento"
                                style="width:${percentual}%"
                            ></span>
                        </span>

                        <strong class="resumo-distribuicao__valor">
                            ${total}
                        </strong>
                    </div>
                `;
            }).join("")}
        </div>
    `;
}


async function carregar_painel() {
    mensagem_painel.textContent = "Carregando resumo da instituição...";

    try {
        const resposta = await fetch(API_PAINEL, {
            headers: {
                "Accept": "application/json"
            },
            credentials: "same-origin"
        });

        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            throw new Error(
                resultado.mensagem || "Não foi possível carregar o painel."
            );
        }

        const dados = resultado.dados;

        if (dados.usuario?.nome) {
            const primeiro_nome = dados.usuario.nome.trim().split(/\s+/)[0];

            titulo_boas_vindas.textContent = `Olá, ${primeiro_nome}!`;
        }

        total_residentes.textContent = dados.indicadores.total_residentes;
        novos_cadastros.textContent = dados.indicadores.novos_cadastros_mes;
        usuarios_ativos.textContent = dados.indicadores.usuarios_ativos;
        registros_hoje.textContent = dados.indicadores.registros_hoje;

        distribuicao(resumo_genero, dados.residentes_por_genero);
        distribuicao(resumo_idades, dados.residentes_por_idade);

        mensagem_painel.textContent = "";

    } catch (erro) {
        mensagem_painel.textContent =
            erro.message || "Não foi possível conectar ao servidor.";
    }
}


carregar_painel();