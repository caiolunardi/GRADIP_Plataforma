# Imagem de ensaio do candidato GRA-2-A1. Parte da imagem local do laboratório
# P3 (gradip-p3-lab-ad812324:1, Wrangler 4.162.0 em /opt/gradip-lab) sem alterá-la:
# só acrescenta o executor abaixo, sem RUN que use rede. A tag é nova e distinta.
FROM gradip-p3-lab-ad812324:1
COPY --chown=pwuser:pwuser executar-candidato.sh /opt/gradip-lab/executar-candidato.sh
ENTRYPOINT ["bash", "/opt/gradip-lab/executar-candidato.sh"]
