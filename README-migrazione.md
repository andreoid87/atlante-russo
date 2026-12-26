# Atlante russo indipendente

Il frontend React viene compilato come sito statico in `dist-pages`. Il Worker in `standalone/worker.ts` espone l'API e usa D1 per quaderni e revisioni. L'accesso usa Google Identity Services e token di sessione firmati dal Worker. Ogni quaderno è associato al subject Google verificato. Nessun dato personale va inserito nel repository pubblico.

La pubblicazione Pages funziona subito in modalità locale quando `VITE_API_BASE` non è impostata. I dati restano nel browser. Esportare periodicamente il quaderno. Dopo la configurazione del backend, impostare la variabile e ripubblicare. Esportare prima il quaderno locale e importarlo nel nuovo account.

## Configurazione iniziale

1. Accedere a Cloudflare con `npx wrangler login`.
2. Creare un database con `npx wrangler d1 create atlante-russo` e inserire il suo ID in `wrangler.toml` al posto dell'ID segnaposto. Se il database esiste già, usare il suo ID.
3. Creare un client OAuth Google di tipo applicazione Web. Registrare le origini JavaScript `https://andreoid87.github.io` e `http://localhost:5173`. Inserire il client ID in `GOOGLE_CLIENT_ID` in `wrangler.toml`. Il client ID è pubblico.
4. Generare un segreto casuale di almeno 32 caratteri e impostarlo con `npx wrangler secret put SESSION_SECRET`. Conservare il segreto fuori dal repository.
5. Eseguire `npm run db:remote` e `npm run deploy:api`. Annotare l'URL HTTPS del Worker restituito da Wrangler.
6. Impostare la variabile GitHub Actions `VITE_API_BASE` all'URL del Worker, ad esempio con `gh variable set VITE_API_BASE --repo andreoid87/atlante-russo`. Avviare il workflow “Pubblica Atlante russo” da Actions o con `gh workflow run` sul repository.
7. Aprire `https://andreoid87.github.io/atlante-russo/` e accedere con Google.

`ALLOWED_ORIGINS` contiene origini senza percorso. Aggiornarlo se cambia il dominio e ridistribuire il Worker. Per lo sviluppo locale usare `npm run db:local`, configurare `.dev.vars` con `GOOGLE_CLIENT_ID` e `SESSION_SECRET`, poi avviare `npm run dev:api` e `npm run dev:pages` in due terminali. Il frontend locale usa `http://localhost:8787` per impostazione predefinita.

## Trasferire il quaderno

Nella versione ChatGPT Sites scegliere “Esporta quaderno” e conservare il JSON in un luogo privato. Accedere al nuovo sito con Google, quindi scegliere “Importa backup” e selezionare il JSON. Confermare la sostituzione. Verificare mappe, lessico, collegamenti e cestino dopo la sincronizzazione e conservare il sito originale fino alla verifica. I salvataggi successivi conservano la revisione precedente in D1. “Backup online” permette di ripristinare una revisione disponibile.

Le identità di ChatGPT e Google sono indipendenti. L'importazione associa il file all'account Google con cui si effettua l'accesso. Non esiste una conversione automatica sicura tra i due identificativi. Per trasferire anche le revisioni storiche non presenti nel JSON occorre esportarle dalla vecchia installazione con accesso autorizzato al suo D1. Il pulsante di esportazione della lavagna salva la versione corrente.

## Verifiche

`npm run check:standalone`, `npm run build:pages` e `npx wrangler deploy --dry-run` verificano la compilazione. Il workflow pubblica soltanto il frontend, mentre il Worker si distribuisce con Wrangler. L'endpoint MCP `/mcp` accetta un bearer di sessione valido; un client esterno necessita di un'integrazione di autenticazione compatibile. Le vecchie route Sites rimangono nel repository come riferimento alla versione originale.
