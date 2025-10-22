import React, { useState } from 'react';
import './App.css';
import { FiUpload, FiCheckCircle } from 'react-icons/fi';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { darcula } from 'react-syntax-highlighter/dist/esm/styles/prism';

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [extractionResult, setExtractionResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleFileChange = (event) => {
    setSelectedFile(event.target.files[0]);
    setExtractionResult(null); // limpa o resultado anterior
  };

  const handleExtraction = async () => {
    if (!selectedFile) {
      alert('Por favor, selecione um arquivo PDF primeiro.');
      return;
    }

    setIsLoading(true);

    const formData = new FormData();
    formData.append('invoicePDF', selectedFile);

    try {
      const response = await fetch('http://localhost:3001/api/extract-data', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        let errorMessage = 'Erro desconhecido na extração. Verifique a conexão com o servidor.';
        
        try {
          const errorJson = await response.json();
          errorMessage = errorJson.details || errorJson.error || errorMessage;
        } catch (e) {
          errorMessage = `Falha na requisição: Status ${response.status} ${response.statusText}`;
        }
        
        throw new Error(errorMessage);
      }

      const result = await response.json();
      setExtractionResult(result);

    } catch (error) {
      console.error('Erro na extração de dados (Frontend):', error);
      alert('Erro: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>Extração de Dados de Nota Fiscal</h1>
        <p>Carregue um PDF de nota fiscal e extraia os dados automaticamente usando IA</p>
      </header>

      <main className="content">
        <div className="card-container">
          <div className="upload-section">
            <FiUpload className="upload-icon" />
            <h3>Upload do PDF</h3>
            <p>Selecione o arquivo PDF da nota fiscal</p>
            <div className="file-input-wrapper">
              <label htmlFor="file-upload" className="file-input-label">
                Escolher Arquivo
              </label>
              <input 
                id="file-upload"
                type="file" 
                accept="application/pdf"
                onChange={handleFileChange}
              />
              <span className="file-name">
                {selectedFile ? selectedFile.name : 'Nenhum arquivo escolhido'}
               </span>
            </div>
          </div>
          <button 
            className="extract-button" 
            onClick={handleExtraction}
            disabled={isLoading || !selectedFile}
          >
            {isLoading ? 'Extraindo...' : 'Extrair Dados'}
          </button>
        </div>

        {extractionResult && (
          <div className="result-section">
            <h3>Dados Extraídos</h3>
            <div className="tabs">
              <button className="tab-button active">JSON</button>
            </div>
            <div className="json-container">
              <div className="json-header">
                <span className="json-title">Dados em JSON</span>
                <button className="copy-button" onClick={() => navigator.clipboard.writeText(JSON.stringify(extractionResult, null, 2))}>
                   <FiCheckCircle /> Copiar JSON
                </button>
              </div>
              <SyntaxHighlighter language="json" style={darcula}>
              {JSON.stringify(extractionResult, null, 2)}
               </SyntaxHighlighter>
            </div>
            <p className="footer-text">
               Este JSON contém todos os dados extraídos da nota fiscal anexada.
            </p>
          </div>
        )}
    </main>
</div>
  );
}

export default App;