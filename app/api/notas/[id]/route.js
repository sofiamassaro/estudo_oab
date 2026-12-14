import pool from "@/lib/db";
import { NextResponse } from "next/server";

// PATCH /api/notas/:id
// Aceita qualquer combinação de: { resolvida, questaoId, tema, exame }.
// Só os campos enviados são alterados.
export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const body = await req.json();

    const colunas = {
      resolvida: "resolvida",
      questaoId: "questao_id",
      tema: "tema",
      exame: "exame",
    };
    const sets = [];
    const valores = [];
    for (const [campo, coluna] of Object.entries(colunas)) {
      if (Object.prototype.hasOwnProperty.call(body, campo)) {
        valores.push(campo === "questaoId" ? body[campo] || null : body[campo]);
        sets.push(`${coluna} = $${valores.length}`);
      }
    }
    if (sets.length === 0) {
      return NextResponse.json({ erro: "Nada para atualizar." }, { status: 400 });
    }

    valores.push(id);
    const { rows } = await pool.query(
      `UPDATE notas SET ${sets.join(", ")} WHERE id = $${valores.length} RETURNING *`,
      valores
    );
    return NextResponse.json(rows[0]);
  } catch (e) {
    return NextResponse.json({ erro: e.message }, { status: 500 });
  }
}

// DELETE /api/notas/:id
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    await pool.query("DELETE FROM notas WHERE id = $1", [id]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ erro: e.message }, { status: 500 });
  }
}
