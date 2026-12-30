const formulario = document.getElementById('form-chamado');
const mensagem = document.getElementById('mensagem');
const botaoCadastrar = formulario.querySelector('button[type="submit"]');
const listaChamados = document.getElementById('lista-chamados');
const contadorChamados = document.getElementById('contador-chamados');
const paginacao = document.getElementById('paginacao');
const buscaInput = document.getElementById('buscar-chamados');
const statusFiltro = document.getElementById('filtrar-status');
const prioridadeFiltro = document.getElementById('filtrar-prioridade');
const limparFiltros = document.getElementById('limpar-filtros');

let paginaAtual = 1;
let buscaTimeout;

formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const chamado = {
        titulo: document.getElementById('titulo').value.trim(),
        descricao: document.getElementById('descricao').value.trim(),
        solicitante: document.getElementById('solicitante').value.trim(),
        prioridade: document.getElementById('prioridade').value
    };

    botaoCadastrar.disabled = true;
    mensagem.textContent = 'Cadastrando chamado...';

    try {
        const resposta = await fetch('/chamados', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(chamado)
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.mensagem || 'Não foi possível cadastrar o chamado.');
        }

        mensagem.textContent = `Chamado #${dados.id} cadastrado com sucesso!`;
        formulario.reset();
        paginaAtual = 1;
        await carregarChamados();
    } catch (erro) {
        mensagem.textContent = `Erro: ${erro.message}`;
    } finally {
        botaoCadastrar.disabled = false;
    }
});

function criarBadge(texto, tipo) {
    const badge = document.createElement('span');
    badge.className = `badge badge-${tipo}-${texto.toLowerCase().replace('_', '-')}`;
    badge.textContent = texto.replace('_', ' ');
    return badge;
}

function criarMeta(rotulo, valor) {
    const item = document.createElement('div');
    item.className = 'meta-item';

    const nome = document.createElement('span');
    nome.textContent = rotulo;

    const conteudo = document.createElement('strong');
    conteudo.textContent = valor;

    item.append(nome, conteudo);
    return item;
}

async function atualizarStatus(id, status, seletor) {
    seletor.disabled = true;

    try {
        const resposta = await fetch(`/chamados/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.mensagem || 'Não foi possível atualizar o status.');
        }

        await carregarChamados();
    } catch (erro) {
        mensagem.textContent = `Erro: ${erro.message}`;
        seletor.disabled = false;
    }
}

async function carregarResumo() {
    const resposta = await fetch('/chamados/resumo');

    if (!resposta.ok) return;

    const resultado = await resposta.json();

    document.getElementById('metric-abertos').textContent = resultado.aberto;
    document.getElementById('metric-andamento').textContent = resultado.em_andamento;
    document.getElementById('metric-resolvidos').textContent = resultado.resolvido;
    document.getElementById('metric-fechados').textContent = resultado.fechado;
}

function criarPaginacao(paginacaoDados) {
    paginacao.replaceChildren();

    if (paginacaoDados.totalPaginas <= 1) return;

    const anterior = document.createElement('button');
    anterior.type = 'button';
    anterior.className = 'secondary-button';
    anterior.textContent = 'Anterior';
    anterior.disabled = paginacaoDados.pagina === 1;
    anterior.addEventListener('click', () => {
        paginaAtual--;
        carregarChamados();
    });

    const atual = document.createElement('span');
    atual.textContent = `Página ${paginacaoDados.pagina} de ${paginacaoDados.totalPaginas}`;

    const proxima = document.createElement('button');
    proxima.type = 'button';
    proxima.className = 'secondary-button';
    proxima.textContent = 'Próxima';
    proxima.disabled = paginacaoDados.pagina === paginacaoDados.totalPaginas;
    proxima.addEventListener('click', () => {
        paginaAtual++;
        carregarChamados();
    });

    paginacao.append(anterior, atual, proxima);
}

async function carregarChamados() {
    listaChamados.className = 'loading-state';
    listaChamados.textContent = 'Carregando chamados...';

    const parametros = new URLSearchParams({ pagina: String(paginaAtual), limite: '20' });

    if (buscaInput.value.trim()) parametros.set('busca', buscaInput.value.trim());
    if (statusFiltro.value) parametros.set('status', statusFiltro.value);
    if (prioridadeFiltro.value) parametros.set('prioridade', prioridadeFiltro.value);

    try {
        const resposta = await fetch(`/chamados?${parametros}`);
        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || 'Não foi possível carregar os chamados.');
        }

        const dados = resultado.dados;
        listaChamados.replaceChildren();
        listaChamados.className = '';
        contadorChamados.textContent = `${resultado.paginacao.total} ${resultado.paginacao.total === 1 ? 'chamado' : 'chamados'}`;

        if (dados.length === 0) {
            listaChamados.className = 'empty-state';
            listaChamados.textContent = 'Nenhum chamado encontrado.';
            paginacao.replaceChildren();
            await carregarResumo();
            return;
        }

        for (const chamado of dados) {
            const cartao = document.createElement('article');
            cartao.className = 'chamado';

            const cabecalho = document.createElement('div');
            cabecalho.className = 'chamado-header';

            const titulo = document.createElement('h3');
            titulo.textContent = `#${chamado.id} — ${chamado.titulo}`;

            const badges = document.createElement('div');
            badges.className = 'badges';
            badges.append(
                criarBadge(chamado.prioridade, 'prioridade'),
                criarBadge(chamado.status, 'status')
            );

            cabecalho.append(titulo, badges);

            const descricao = document.createElement('p');
            descricao.className = 'chamado-descricao';
            descricao.textContent = chamado.descricao;

            const meta = document.createElement('div');
            meta.className = 'chamado-meta';
            meta.append(
                criarMeta('Solicitante', chamado.solicitante),
                criarMeta('Criado em', new Date(chamado.criado_em).toLocaleString('pt-BR'))
            );

            const statusAction = document.createElement('div');
            statusAction.className = 'status-action';

            const statusLabel = document.createElement('label');
            statusLabel.htmlFor = `status-${chamado.id}`;
            statusLabel.textContent = 'Alterar status';

            const statusSelect = document.createElement('select');
            statusSelect.id = `status-${chamado.id}`;

            for (const status of ['aberto', 'em_andamento', 'resolvido', 'fechado']) {
                const opcao = document.createElement('option');
                opcao.value = status;
                opcao.textContent = status.replace('_', ' ');
                opcao.selected = status === chamado.status;
                statusSelect.append(opcao);
            }

            statusSelect.addEventListener('change', () => {
                atualizarStatus(chamado.id, statusSelect.value, statusSelect);
            });

            statusAction.append(statusLabel, statusSelect);
            cartao.append(cabecalho, descricao, meta, statusAction);
            listaChamados.append(cartao);
        }

        criarPaginacao(resultado.paginacao);
        await carregarResumo();
    } catch (erro) {
        listaChamados.className = 'error-state';
        listaChamados.textContent = `Erro: ${erro.message}`;
        contadorChamados.textContent = '0 chamados';
        paginacao.replaceChildren();
    }
}

buscaInput.addEventListener('input', () => {
    clearTimeout(buscaTimeout);
    buscaTimeout = setTimeout(() => {
        paginaAtual = 1;
        carregarChamados();
    }, 300);
});

statusFiltro.addEventListener('change', () => {
    paginaAtual = 1;
    carregarChamados();
});

prioridadeFiltro.addEventListener('change', () => {
    paginaAtual = 1;
    carregarChamados();
});

limparFiltros.addEventListener('click', () => {
    buscaInput.value = '';
    statusFiltro.value = '';
    prioridadeFiltro.value = '';
    paginaAtual = 1;
    carregarChamados();
});

carregarChamados();