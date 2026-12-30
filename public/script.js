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

function criarInformacao(rotulo, valor) {
    const paragrafo = document.createElement('p');

    paragrafo.textContent = `${rotulo}: ${valor}`;

    return paragrafo;
}

async function carregarChamados() {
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

        if (dados.length === 0) {
            listaChamados.textContent = 'Nenhum chamado cadastrado.';
            return;
        }

        for (const chamado of dados) {
            const cartao = document.createElement('article');
            cartao.classList.add('chamado');

            const titulo = document.createElement('h3');
            titulo.textContent = `#${chamado.id} — ${chamado.titulo}`;

            const descricao = criarInformacao(
                'Descrição',
                chamado.descricao
            );

            const solicitante = criarInformacao(
                'Solicitante',
                chamado.solicitante
            );

            const prioridade = criarInformacao(
                'Prioridade',
                chamado.prioridade
            );

            const status = criarInformacao(
                'Status',
                chamado.status
            );

            const data = criarInformacao(
                'Criado em',
                new Date(chamado.criado_em).toLocaleString('pt-BR')
            );

            cartao.append(
                titulo,
                descricao,
                solicitante,
                prioridade,
                status,
                data
            );

            listaChamados.append(cartao);
        }
    } catch (erro) {
        listaChamados.textContent = `Erro: ${erro.message}`;
    }
}

carregarChamados();