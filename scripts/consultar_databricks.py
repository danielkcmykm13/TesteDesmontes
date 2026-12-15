import json
import os
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path

from databricks import sql
from databricks.sdk.core import Config, oauth_service_principal

TABLE = "`detran-sandbox`.`detran-x`.`place_id_desmontes_sem_tratamento`"
OUTPUT = Path("frontend/dados.json")


def serialize(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="replace")
    return value


def main():
    host = os.environ["DATABRICKS_SERVER_HOSTNAME"].strip()
    http_path = os.environ["DATABRICKS_HTTP_PATH"].strip()
    client_id = os.environ["DATABRICKS_CLIENT_ID"].strip()
    client_secret = os.environ["DATABRICKS_CLIENT_SECRET"].strip()

    def credential_provider():
        config = Config(
            host=f"https://{host}",
            client_id=client_id,
            client_secret=client_secret,
        )
        return oauth_service_principal(config)

    query = f"""
        SELECT *
        FROM {TABLE}
        ORDER BY data_processamento DESC NULLS LAST
    """

    print("Conectando ao SQL Warehouse e consultando a tabela...")
    with sql.connect(
        server_hostname=host,
        http_path=http_path,
        credentials_provider=credential_provider,
    ) as connection:
        with connection.cursor() as cursor:
            cursor.execute(query)
            columns = [column[0] for column in cursor.description]
            rows = [
                {name: serialize(value) for name, value in zip(columns, row)}
                for row in cursor.fetchall()
            ]

    payload = {
        "origem": TABLE,
        "quantidade": len(rows),
        "atualizado_em_utc": datetime.now().astimezone().isoformat(),
        "registros": rows,
    }

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    temp_output = OUTPUT.with_suffix(".json.tmp")
    temp_output.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    temp_output.replace(OUTPUT)

    print(f"Consulta concluída. Registros recebidos: {len(rows)}.")
    print("Arquivo JSON atualizado. Nenhuma credencial foi gravada no arquivo.")


if __name__ == "__main__":
    main()
