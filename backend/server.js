require('dotenv').config();

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const { GoogleGenAI } = require('@google/genai');

const app = express();
const port = 3001; 
const API_KEY = process.env.GEMINI_API_KEY;

const genAI = new GoogleGenAI({ apiKey: API_KEY });

const upload = multer({ dest: 'uploads/' });

app.use(cors());
app.use(express.json());

// Converte um arquivo local em um objeto inlineData (Base64)
function fileToGenerativePart(filePath, mimeType) {
    if (!fs.existsSync(filePath)) {
        throw new Error(`Arquivo não encontrado no caminho: ${filePath}`);
    }
    return {
        inlineData: {
            data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
            mimeType
        },
    };
}

app.post('/api/extract-data', upload.single('invoicePDF'), async (req, res) => {
    
    // 1. Validação do Arquivo
    if (!req.file) {
        return res.status(400).json({ error: 'Nenhum arquivo PDF enviado.' });
    }

    const pdfPath = req.file.path;
    const pdfMimeType = req.file.mimetype;

    try {
        // 2. Prepara o PDF para o Gemini
        const pdfPart = fileToGenerativePart(pdfPath, pdfMimeType);

        // 3. Define as categorias e o Prompt
        const categorias = [
            "INSUMOS AGRÍCOLAS", "MANUTENÇÃO E OPERAÇÃO", "RECURSOS HUMANOS",
            "SERVIÇOS OPERACIONAIS", "INFRAESTRUTURA E UTILIDADES",
            "ADMINISTRATIVAS", "SEGUROS E PROTEÇÃO", "IMPOSTOS E TAXAS", "INVESTIMENTOS"
        ].join(", ");

        const prompt = `
            Você é um assistente especialista em extração de dados de notas fiscais. 
            Extraia os seguintes campos do documento PDF anexo e retorne APENAS o JSON. 
            Não inclua nenhum texto explicativo, apenas o objeto JSON.

            Campos obrigatórios:
            - Fornecedor (Razão Social, Nome Fantasia, CNPJ)
            - Faturado (Nome Completo, CPF)
            - NumeroDaNotaFiscal
            - DataDeEmissao (formato YYYY-MM-DD)
            - DescricaoDosProdutos (array de strings)
            - QuantidadeDeParcelas (em formato numérico, sempre 1)
            - DataDeVencimento (formato YYYY-MM-DD)
            - ValorTotal (em formato numérico com ponto decimal, ex: 123.45)
            - ClassificacaoDaDespesa (Classifique em uma das seguintes categorias: ${categorias}).
        `;

        // 4. Configuração para forçar a saída JSON
        const responseConfig = {
            responseMimeType: "application/json",
        };

        // 5. CHAMADA CORRIGIDA: Usa a função generateContent diretamente
        const result = await genAI.models.generateContent({
            model: "gemini-2.5-flash", 
            contents: [pdfPart, { text: prompt }],
            config: responseConfig 
        });

        // 6. Processamento e Envio da Resposta
        const jsonString = result.text.trim();
        
        res.json(JSON.parse(jsonString));

    } catch (error) {
        console.error('ERRO CRÍTICO NA API GEMINI OU NO SERVIDOR:', error); 
        
        res.status(500).json({ 
            error: 'Falha interna do servidor ao processar o PDF.', 
            details: error.message || 'Verifique o log do servidor para mais informações.'
        });
    } finally {
        // 7. Limpa o arquivo temporário
        if (pdfPath) {
            fs.unlink(pdfPath, (err) => {
                if (err) console.error("Erro ao deletar arquivo temporário:", err);
            });
        }
    }
});

app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
});