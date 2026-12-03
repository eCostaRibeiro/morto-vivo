@echo off
setlocal
node "%~dp0build.cjs"
if errorlevel 1 (
  echo.
  echo Nao foi possivel gerar o pacote da extensao.
  echo Corrija o problema acima e tente de novo.
  pause
  exit /b 1
)
echo.
echo Pacote gerado na pasta dist, na subpasta com o numero da versao.
echo O arquivo .zip pronto para envio esta em dist, com o mesmo nome.
echo.
echo Envie apenas o .zip para quem vai instalar a extensao.
pause
