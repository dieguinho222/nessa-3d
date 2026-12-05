# Nessa 3D – versione pubblica senza login

ATTENZIONE: chiunque può leggere, inserire, modificare ed eliminare i dati anche direttamente tramite API. Non usare dati personali dei clienti o informazioni riservate. Un repository privato non protegge il database pubblico.

1. Supabase: apri il progetto Nessa 3D, SQL Editor > New query, incolla supabase.sql e premi Run. Non serve creare utenti. La nuova tabella nessa_public_records è separata dai dati precedenti, che non vengono trasferiti automaticamente.
2. In Connect / Settings > API Keys copia Project URL e chiave publishable (oppure anon legacy). Sono già inseriti in config.js per il tuo progetto. Mai usare service_role o secret key.
3. GitHub: estrai lo ZIP e carica tutti i file nella radice del repository nessa-3d, sostituendo quelli precedenti. Commit changes.
4. Vercel: se il repository è già collegato, il commit normalmente avvia un nuovo deploy. Altrimenti Add New > Project, importa il repository, Framework Preset Other, senza build, Deploy.
5. Apri il dominio Vercel da PC e telefono. Salva un prodotto di prova e premi Aggiorna dati online sull’altro dispositivo.
6. iPhone: Safari > Condividi > Aggiungi alla schermata Home.

Sincronizzazione: caricamento all’apertura, dopo ogni modifica, manuale e ogni 15 secondi sul riepilogo visibile. Non in tempo reale; i moduli aperti non vengono aggiornati automaticamente per non perdere la compilazione. Modifiche contemporanee possono sovrascriversi. Backup JSON disponibile. Serve Internet. I costi e margini sono stime, non contabilità fiscale.
