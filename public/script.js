const formulario = document.getElementById('form-chamado');
const mensagem = document.getElementById('mensagem');
const botaoCadastrar = formulario.querySelector('button[type="submit"]');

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
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(chamado)
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(
                dados.mensagem || 'Não foi possível cadastrar o chamado.'
            );
        }

        mensagem.textContent = `Chamado #${dados.id} cadastrado com sucesso!`;
        
        formulario.reset();

        await carregarChamados();
    } catch (erro) {
        mensagem.textContent = `Erro: ${erro.message}`;
    } finally {
        botaoCadastrar.disabled = false;
    }
});

const listaChamados = document.getElementById('lista-chamados');
const contadorChamados = document.getElementById('contador-chamados');

function criarBadge(texto, tipo) {
    const badge = document.createElement('span');
    badge.className = `badge badge-${tipo}-${texto.toLowerCase()}`;
    badge.textContent = texto;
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

async function carregarChamados() {
    listaChamados.className = 'loading-state';
    listaChamados.textContent = 'Carregando chamados...';

    try {
        const resposta = await fetch('/chamados');
        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(
                dados.mensagem || 'Não foi possível carregar os chamados.'
            );
        }

        listaChamados.replaceChildren();
        listaChamados.className = '';
        contadorChamados.textContent = `${dados.length} ${dados.length === 1 ? 'chamado' : 'chamados'}`;

        if (dados.length === 0) {
            listaChamados.className = 'empty-state';
            listaChamados.textContent = 'Nenhum chamado cadastrado.';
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
                criarMeta(
                    'Criado em',
                    new Date(chamado.criado_em).toLocaleString('pt-BR')
                )
            );

            cartao.append(cabecalho, descricao, meta);
            listaChamados.append(cartao);
        }
    } catch (erro) {
        listaChamados.className = 'error-state';
        listaChamados.textContent = `Erro: ${erro.message}`;
        contadorChamados.textContent = '0 chamados';
    }
}

carregarChamados();