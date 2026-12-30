const express = require('express');
const pool = require('./db');
const path = require('node:path');
const app = express();
const porta = 3000; 

app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));
app.get('/teste-banco',async (req, res) => {
    try {
        const resultado = await pool.query(
            'SELECT current_database() AS banco'
        );
        res.json(resultado.rows[0]);
    } catch(erro) {
        console.error('Erro na conexão:', erro.message);
        res.status(500).json({
            mensagem: "Não foi possivel consultar o banco"
        })
    }
})
app.post('/chamados', async (req, res) => {
    const {
        titulo,
        descricao,
        solicitante,
        prioridade = 'media'
    } = req.body || {};

    if (
        typeof titulo !== 'string' ||
        typeof descricao !== 'string' ||
        typeof solicitante !== 'string'
    ) {
        return res.status(400).json({
            mensagem: 'Informe título, descrição e solicitante como texto.'
        });
    }

    if (!titulo.trim() || !descricao.trim() || !solicitante.trim()) {
        return res.status(400).json({
            mensagem: 'Os campos obrigatórios não podem ficar vazios.'
        });
    }

    if (titulo.length > 120 || solicitante.length > 100) {
        return res.status(400).json({
            mensagem: 'Título: máximo de 120 caracteres. Solicitante: máximo de 100.'
        });
    }

    const prioridades = ['baixa', 'media', 'alta', 'urgente'];

    if (!prioridades.includes(prioridade)) {
        return res.status(400).json({
            mensagem: 'Prioridade inválida.'
        });
    }

    try {
        const resultado = await pool.query(
            `INSERT INTO chamados
                (titulo, descricao, solicitante, prioridade)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [titulo.trim(), descricao.trim(), solicitante.trim(), prioridade]
        );

        res.status(201).json(resultado.rows[0]);
    } catch (erro) {
        console.error('Erro ao cadastrar chamado:', erro.message);

        res.status(500).json({
            mensagem: 'Não foi possível cadastrar o chamado.'
        });
    }
});
app.get('/chamados', async (req, res) => {
    const {
        status,
        prioridade,
        busca = '',
        pagina = '1',
        limite = '20'
    } = req.query;

    const statusPermitidos = ['aberto', 'em_andamento', 'resolvido', 'fechado'];
    const prioridades = ['baixa', 'media', 'alta', 'urgente'];
    const paginaNumero = Number(pagina);
    const limiteNumero = Number(limite);

    if (status !== undefined && !statusPermitidos.includes(status)) {
        return res.status(400).json({ mensagem: 'Status inválido.' });
    }

    if (prioridade !== undefined && !prioridades.includes(prioridade)) {
        return res.status(400).json({ mensagem: 'Prioridade inválida.' });
    }

    if (
        !Number.isInteger(paginaNumero) || paginaNumero < 1 ||
        !Number.isInteger(limiteNumero) || limiteNumero < 1 || limiteNumero > 100
    ) {
        return res.status(400).json({
            mensagem: 'Página ou limite inválido.'
        });
    }

    const valores = [];
    let sql = 'SELECT * FROM chamados WHERE 1 = 1';

    if (status !== undefined) {
        valores.push(status);
        sql += ` AND status = $${valores.length}`;
    }

    if (prioridade !== undefined) {
        valores.push(prioridade);
        sql += ` AND prioridade = $${valores.length}`;
    }

    if (typeof busca === 'string' && busca.trim()) {
        valores.push(`%${busca.trim()}%`);
        sql += ` AND (titulo ILIKE $${valores.length} OR descricao ILIKE $${valores.length} OR solicitante ILIKE $${valores.length})`;
    }

    const deslocamento = (paginaNumero - 1) * limiteNumero;
    let sqlContagem = sql.replace('SELECT *', 'SELECT COUNT(*)');

    valores.push(limiteNumero, deslocamento);
    sql += ` ORDER BY id DESC LIMIT $${valores.length - 1} OFFSET $${valores.length}`;

    try {
        const valoresFiltro = valores.slice(0, -2);
        const [resultado, contagem] = await Promise.all([
            pool.query(sql, valores),
            pool.query(sqlContagem, valoresFiltro)
        ]);

        const total = Number(contagem.rows[0].count);

        res.status(200).json({
            dados: resultado.rows,
            paginacao: {
                pagina: paginaNumero,
                limite: limiteNumero,
                total,
                totalPaginas: Math.ceil(total / limiteNumero)
            }
        });
    } catch (erro) {
        console.error('Erro ao listar chamados:', erro.message);

        res.status(500).json({
            mensagem: 'Não foi possível listar os chamados.'
        });
    }
});
app.get('/chamados/resumo', async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT status, COUNT(*)::integer AS total
            FROM chamados
            GROUP BY status
        `);

        const resumo = {
            aberto: 0,
            em_andamento: 0,
            resolvido: 0,
            fechado: 0
        };

        for (const item of resultado.rows) {
            resumo[item.status] = item.total;
        }

        res.status(200).json(resumo);
    } catch (erro) {
        console.error('Erro ao resumir chamados:', erro.message);
        res.status(500).json({ mensagem: 'Não foi possível carregar o resumo.' });
    }
});

app.patch('/chamados/:id/status', async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body || {};

    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
        return res.status(400).json({
            mensagem: 'Informe um ID inteiro positivo válido.'
        });
    }

    const statusPermitidos = [
        'aberto',
        'em_andamento',
        'resolvido',
        'fechado'
    ];

    if (!statusPermitidos.includes(status)) {
        return res.status(400).json({
            mensagem: 'Status inválido. Use: aberto, em_andamento, resolvido ou fechado.'
        });
    }

    try {
        const resultado = await pool.query(
            `UPDATE chamados
             SET status = $1
             WHERE id = $2
             RETURNING *`,
            [status, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        res.status(200).json(resultado.rows[0]);
    } catch (erro) {
        console.error('Erro ao atualizar status:', erro.message);

        res.status(500).json({
            mensagem: 'Não foi possível atualizar o status.'
        });
    }
});


app.put('/chamados/:id', async (req, res) => {
    const id = Number(req.params.id);

    const {
        titulo,
        descricao,
        solicitante,
        prioridade,
        status
    } = req.body || {};

    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
        return res.status(400).json({
            mensagem: 'Informe um ID inteiro positivo válido.'
        });
    }

    if (
        typeof titulo !== 'string' ||
        typeof descricao !== 'string' ||
        typeof solicitante !== 'string'
    ) {
        return res.status(400).json({
            mensagem: 'Informe título, descrição e solicitante como texto.'
        });
    }

    if (!titulo.trim() || !descricao.trim() || !solicitante.trim()) {
        return res.status(400).json({
            mensagem: 'Os campos obrigatórios não podem ficar vazios.'
        });
    }

    if (titulo.length > 120 || solicitante.length > 100) {
        return res.status(400).json({
            mensagem: 'Título: máximo de 120 caracteres. Solicitante: máximo de 100.'
        });
    }

    const prioridades = ['baixa', 'media', 'alta', 'urgente'];
    const statusPermitidos = ['aberto', 'em_andamento', 'resolvido', 'fechado'];

    if (
        !prioridades.includes(prioridade) ||
        !statusPermitidos.includes(status)
    ) {
        return res.status(400).json({
            mensagem: 'Informe uma prioridade e um status válidos.'
        });
    }

    try {
        const resultado = await pool.query(
            `UPDATE chamados
             SET titulo = $1,
                 descricao = $2,
                 solicitante = $3,
                 prioridade = $4,
                 status = $5
             WHERE id = $6
             RETURNING *`,
            [
                titulo.trim(),
                descricao.trim(),
                solicitante.trim(),
                prioridade,
                status,
                id
            ]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        res.status(200).json(resultado.rows[0]);
    } catch (erro) {
        console.error('Erro ao editar chamado:', erro.message);

        res.status(500).json({
            mensagem: 'Não foi possível editar o chamado.'
        });
    }
});
app.delete('/chamados/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
        return res.status(400).json({
            mensagem: 'Informe um ID inteiro positivo válido.'
        });
    }

    try {
        const resultado = await pool.query(
            'DELETE FROM chamados WHERE id = $1 RETURNING *',
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        res.status(200).json({
            mensagem: 'Chamado excluído com sucesso.',
            chamado: resultado.rows[0]
        });
    } catch (erro) {
        console.error('Erro ao excluir chamado:', erro.message);

        res.status(500).json({
            mensagem: 'Não foi possível excluir o chamado.'
        });
    }
});


app.listen(porta, () => {
    console.log(`Servidor rodando em http://localhost:${porta}`);
});