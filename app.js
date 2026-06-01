'use strict';

const gridAnimes = document.getElementById('grid-animes');
const campoBusca = document.getElementById('campo-busca');
const botoesFiltro = document.querySelectorAll('.filter-btn');

let timeoutBusca = null;
let filtroAtual = 'all'; // Controla se exibe TV, Filmes ou Tudo

/**
 * Tradução automatizada e assíncrona com MyMemory API (Gratuita).
 */
async function traduzirTexto(texto) {
    try {
        if (!texto || texto === 'Others') return 'Outros';
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(texto)}&langpair=en|pt-BR`;
        const resposta = await fetch(url);
        const dados = await resposta.json();
        return dados.responseData.translatedText || texto;
    } catch (erro) {
        console.error("Falha na ponte de tradução:", erro);
        return texto;
    }
}

/**
 * Constrói os cards misturando o modelo de exibição informativa do IMDb 
 * com o contraste e estilo marcante do mundo dos animes.
 */
async function exibirCardsNaTela(listaDeAnimes) {
    gridAnimes.innerHTML = '';

    if (!listaDeAnimes || listaDeAnimes.length === 0) {
        gridAnimes.innerHTML = `
            <div class="col-span-full text-center py-12">
                <p class="text-[26px] text-red-400">Nenhum título encontrado para os critérios selecionados.</p>
            </div>
        `;
        return;
    }

    // Filtra pelo tipo de mídia caso o usuário clique nos botões laterais (Estilo IMDb)
    let animesFiltrados = listaDeAnimes;
    if (filtroAtual !== 'all') {
        animesFiltrados = listaDeAnimes.filter(anime => anime.type && anime.type.toLowerCase() === filtroAtual);
    }

    for (const anime of animesFiltrados) {
        const generoOriginal = (anime.genres && anime.genres.length > 0) ? anime.genres[0].name : 'Others';
        const generoTraduzido = await traduzirTexto(generoOriginal);
        const tituloIdeal = anime.title_english || anime.title;
        
        // Pega o ano de exibição ou marca como ignorado
        const anoLancamento = anime.year ? anime.year : 'N/A';
        
        // Pega a nota no formato MyAnimeList (Ex: 8.75) para simular a estrela do IMDb
        const notaAvaliacao = anime.score ? anime.score.toFixed(1) : '0.0';

        // Arquitetura de Card Animeresco-IMDb: Capa limpa embaixo, caixa escura de dados embaixo
        const cardStructure = `
            <div class="bg-[#1A1D24] rounded-xl overflow-hidden border border-white/5 shadow-xl flex flex-col group hover:border-[#FF9500]/50 transition-all duration-300">
                
                <div class="relative aspect-[16/11] overflow-hidden bg-black">
                    <img 
                        src="${anime.images.jpg.large_image_url}" 
                        alt="${tituloIdeal}" 
                        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100"
                    >
                    <div class="absolute top-3 left-3 bg-black/70 backdrop-blur-sm text-[12px] font-sans font-bold text-gray-300 px-2.5 py-1 rounded-md uppercase tracking-wider">
                        ${generoTraduzido}
                    </div>
                </div>

                <div class="p-4 flex flex-col justify-between flex-grow bg-[#14161D] space-y-3">
                    
                    <div>
                        <div class="flex items-center gap-1.5 text-sm font-sans font-bold text-gray-400 mb-1">
                            <span class="text-[#FF9500] text-base">⭐</span>
                            <span class="text-white text-base">${notaAvaliacao}</span> <span class="text-gray-500 font-normal">/10</span>
                            <span class="ml-auto text-[12px] bg-[#262A34] px-2 py-0.5 rounded text-gray-400">${anoLancamento}</span>
                        </div>

                        <h4 class="text-[22px] md:text-[24px] text-white uppercase font-extrabold line-clamp-1 tracking-wide [-webkit-text-stroke:0.3px_#000]">
                            ${tituloIdeal}
                        </h4>
                    </div>

                    <div class="pt-2">
                        <a 
                            href="${anime.url}" 
                            target="_blank" 
                            class="w-full text-center inline-block text-[14px] font-sans font-bold text-[#FF9500] hover:text-black border border-[#FF9500]/30 hover:bg-[#FF9500] py-2 rounded-lg transition-all duration-300 bg-[#1A1D24] uppercase tracking-wider"
                        >
                            Ver Detalhes
                        </a>
                    </div>

                </div>

            </div>
        `;

        gridAnimes.innerHTML += cardStructure;
    }
}

/**
 * Consulta a API do Jikan para buscar os principais dados de engajamento do momento.
 */
async function requistarDadosDoServidor(termoBusca = '') {
    gridAnimes.innerHTML = `
        <div class="col-span-full text-center py-20">
            <p class="text-[24px] text-gray-400 animate-pulse">Consultando o banco de dados dos animes...</p>
        </div>
    `;

    try {
        let url = 'https://api.jikan.moe/v4/top/anime?filter=bypopularity';
        if (termoBusca) {
            url = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(termoBusca)}&order_by=popularity`;
        }
        
        const resposta = await fetch(url);
        const dados = await resposta.json();
        await exibirCardsNaTela(dados.data);
    } catch (erro) {
        console.error("Erro na comunicação global da aplicação:", erro);
        gridAnimes.innerHTML = `<p class="text-center text-[24px] col-span-full text-red-500 font-sans">Falha na conexão com os servidores. Tente novamente em instantes.</p>`;
    }
}

// Escuta a digitação na barra de buscas e gerencia as chamadas ao servidor
campoBusca.addEventListener('input', (evento) => {
    const valorInput = evento.target.value.trim();
    clearTimeout(timeoutBusca);

    timeoutBusca = setTimeout(async () => {
        if (valorInput.length === 0) {
            await requistarDadosDoServidor();
            return;
        }
        if (valorInput.length < 3) return;
        await requistarDadosDoServidor(valorInput);
    }, 600);
});

// Adiciona os eventos de escuta na barra lateral de Filtros Rápidos (Estilo IMDb)
botoesFiltro.forEach(botao => {
    botao.addEventListener('click', async (e) => {
        // Altera as classes visuais do botão ativo
        botoesFiltro.forEach(btn => {
            btn.classList.remove('bg-[#FF9500]', 'text-black', 'active');
            btn.classList.add('bg-[#262A34]', 'text-gray-300');
        });
        botao.classList.remove('bg-[#262A34]', 'text-gray-300');
        botao.classList.add('bg-[#FF9500]', 'text-black', 'active');

        // Atualiza a variável global de controle de exibição
        filtroAtual = botao.getAttribute('data-type');
        
        // Pega o termo atual que está na busca para filtrar em cima dele ou reseta para os populares
        const termoAtual = campoBusca.value.trim();
        await requistarDadosDoServidor(termoAtual);
    });
});

// Disparo inicial automático da aplicação
requistarDadosDoServidor();