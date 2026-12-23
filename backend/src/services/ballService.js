const { pool } = require("../config/db");
const { broadcastBall } = require("../websocket/wsHub");
const { generateBall } = require("../simulator/ballSimulator");

const simulateBalls = async (matchId, count = 1, innings = 1) => {

    // Validate input
    if (!matchId || typeof matchId !== "string") {
        const error = new Error("Invalid match ID");
        error.status = 400;
        throw error;
    }

    if (!Number.isInteger(count) || count < 1 || count > 36) {
        const error = new Error("Count must be between 1 and 36");
        error.status = 400;
        throw error;
    }

    if (![1, 2].includes(innings)) {
        const error = new Error("Innings must be 1 or 2");
        error.status = 400;
        throw error;
    }

    const client = await pool.connect();

    let savedBalls = [];

    try {
        // Start Database Transaction
        await client.query("BEGIN");

        // Lock this match to prevent duplicate sequences
        // during simultaneous requests.
        await client.query(
            "SELECT pg_advisory_xact_lock(hashtext($1))",
            [matchId]
        );

        // Check whether match exists
        const matchResult = await client.query(
            `SELECT id, status
             FROM matches
             WHERE id = $1`,
            [matchId]
        );

        if (matchResult.rows.length === 0) {
            const error = new Error("Match not found");
            error.status = 404;
            throw error;
        }

        if (matchResult.rows[0].status !== "live") {
            const error = new Error("Match is not live");
            error.status = 400;
            throw error;
        }

        // Get latest sequence for this match.
        // Sequence is shared across both innings.
        const seqResult = await client.query(
            `SELECT COALESCE(MAX(seq), 0) AS last_seq
             FROM balls
             WHERE match_id = $1`,
            [matchId]
        );

        let nextSeq =
            BigInt(seqResult.rows[0].last_seq) + 1n;

        // Get latest ball of the selected innings
        const lastBallResult = await client.query(
            `SELECT over_number, ball_number, is_legal
             FROM balls
             WHERE match_id = $1
             AND innings = $2
             ORDER BY seq DESC
             LIMIT 1`,
            [matchId, innings]
        );

        let overNumber = 1;
        let ballNumber = 1;

        if (lastBallResult.rows.length > 0) {

            const lastBall = lastBallResult.rows[0];

            overNumber = Number(lastBall.over_number);
            ballNumber = Number(lastBall.ball_number);

            // Only legal deliveries count towards an over.
            if (lastBall.is_legal) {

                if (ballNumber === 6) {
                    overNumber += 1;
                    ballNumber = 1;
                } else {
                    ballNumber += 1;
                }
            }
        }

        // Generate and save balls
        for (let i = 0; i < count; i++) {

            const ball = generateBall();

            // Calculate total runs safely
            const totalRuns =
                ball.batsman_runs + ball.extra_runs;

            const result = await client.query(
                `INSERT INTO balls (
                    match_id,
                    seq,
                    innings,
                    over_number,
                    ball_number,
                    batsman_runs,
                    extra_runs,
                    total_runs,
                    is_legal,
                    is_wicket,
                    wicket_type
                )
                VALUES (
                    $1, $2, $3, $4, $5,
                    $6, $7, $8, $9, $10, $11
                )
                RETURNING *`,
                [
                    matchId,
                    nextSeq.toString(),
                    innings,
                    overNumber,
                    ballNumber,
                    ball.batsman_runs,
                    ball.extra_runs,
                    totalRuns,
                    ball.is_legal,
                    ball.is_wicket,
                    ball.wicket_type
                ]
            );

            const savedBall = result.rows[0];

            savedBalls.push(savedBall);

            // Increase global match sequence
            nextSeq += 1n;

            // Update over and ball number
            // only when delivery is legal.
            if (ball.is_legal) {

                if (ballNumber === 6) {
                    overNumber += 1;
                    ballNumber = 1;
                } else {
                    ballNumber += 1;
                }
            }
        }

        // Save all balls permanently
        await client.query("COMMIT");

        console.log(
            `${savedBalls.length} balls saved for match ${matchId}`
        );

    } catch (error) {

        // Rollback if database operation fails
        await client.query("ROLLBACK").catch(() => {});

        console.error(
            "Simulate balls error:",
            error.message
        );

        throw error;

    } finally {

        // Release database connection
        client.release();
    }

    // Broadcast only after successful COMMIT.
    // A broadcasting error must not undo saved database data.
    for (const ball of savedBalls) {
        try {
            broadcastBall(matchId, ball);
        } catch (error) {
            console.error(
                "Ball broadcast error:",
                error.message
            );
        }
    }

    return savedBalls;
};

module.exports = {
    simulateBalls
};
