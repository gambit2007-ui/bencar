# ROBERTO AUTOS - demonstracao

Execute `npm run build:demo` para gerar `demo/dist/`. Esta build nao usa
Supabase nem exige login. Contem dados ficticios e permite testar cadastros,
edicao, exclusao, arquivos e fotos. Os registros ficam apenas no navegador
do visitante (localStorage e IndexedDB); nao sao sincronizados entre aparelhos.
O botao "Reiniciar dados" restaura os exemplos.

O projeto de producao permanece separado e continua exigindo login.
