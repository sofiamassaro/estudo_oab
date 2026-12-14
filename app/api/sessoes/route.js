import pool from "@/lib/db";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// GET /api/sessoes -> sessões de estudo, mais recentes primeiro
export async function GET() {
  try {
    const { rows } = await pool.query(
      "SELECT id, inicio, fim, segundos FROM sessoes_estudo ORDER BY inicio DESC"
    );
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ erro: e.message }, { status: 500 });
  }
}

// POST /api/sessoes  body: { inicio, fim, segundos }
// inicio/fim em ISO 8601; segundos = tempo efetivo (sem as pausas).
export async function POST(req) {
  try {
    const { inicio, fim, segundos } = await req.json();
    const s = Math.round(Number(segundos));
    if (!inicio || !fim || !Number.isFinite(s) || s <= 0) {
      return NextResponse.json({ erro: "Sessão inválida." }, { status: 400 });
    }
    const { rows } = await pool.query(
      `INSERT INTO sessoes_estudo (inicio, fim, segundos)
       VALUES ($1, $2, $3)
       RETURNING id, inicio, fim, segundos`,
      [inicio, fim, s]
    );
    return NextResponse.json(rows[0]);
  } catch (e) {
    return NextResponse.json({ erro: e.message }, { status: 500 });
  }
}
