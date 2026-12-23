# Reliability standard (internal)

- R4. Every call to a storage vendor must give up after 20 seconds, so that one stuck vendor cannot hold a worker.
- R5. Pull requests that change a time limit must say what happens to work in progress.
