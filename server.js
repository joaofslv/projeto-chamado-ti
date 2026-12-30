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
    try {
        const resultado = await pool.query(
            'SELECT * FROM chamados ORDER BY id DESC'
        );

        res.status(200).json(resultado.rows);
    } catch (erro) {
        console.error('Erro ao listar chamados:', erro.message);

        res.status(500).json({
            mensagem: 'Não foi possível listar os chamados.'
        });
    }
});
app.get('/chamados', async (req, res) => {
    const { status, prioridade } = req.query;

    const statusPermitidos = [
        'aberto',
        'em_andamento',
        'resolvido',
        'fechado'
    ];

    const prioridades = ['baixa', 'media', 'alta', 'urgente'];

    if (status !== undefined && !statusPermitidos.includes(status)) {
        return res.status(400).json({
            mensagem: 'Status inválido.'
        });
    }

    if (prioridade !== undefined && !prioridades.includes(prioridade)) {
        return res.status(400).json({
            mensagem: 'Prioridade inválida.'
        });
    }

    let sql = 'SELECT * FROM chamados WHERE 1 = 1';
    const valores = [];

    if (status !== undefined) {
        valores.push(status);
        sql += ` AND status = $${valores.length}`;
    }

    if (prioridade !== undefined) {
        valores.push(prioridade);
        sql += ` AND prioridade = $${valores.length}`;
    }

    sql += ' ORDER BY id DESC';

    try {
        const resultado = await pool.query(sql, valores);

        res.status(200).json(resultado.rows);
    } catch (erro) {
        console.error('Erro ao listar chamados:', erro.message);

        res.status(500).json({
            mensagem: 'Não foi possível listar os chamados.'
        });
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