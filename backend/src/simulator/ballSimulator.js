const generateBall = () => {

    // Random number between 0 and 100
    const random = Math.random() * 100;

    let batsmanRuns = 0;
    let extraRuns = 0;
    let isLegal = true;
    let isWicket = false;
    let wicketType = null;

    // Wicket: 5%
    if (random < 5) {
        isWicket = true;
        wicketType = "bowled";
    }

    // Dot Ball: 20%
    else if (random < 25) {
        batsmanRuns = 0;
    }

    // 1 Run: 25%
    else if (random < 50) {
        batsmanRuns = 1;
    }

    // 2 Runs: 10%
    else if (random < 60) {
        batsmanRuns = 2;
    }

    // 3 Runs: 2%
    else if (random < 62) {
        batsmanRuns = 3;
    }

    // Four: 18%
    else if (random < 80) {
        batsmanRuns = 4;
    }

    // Six: 12%
    else if (random < 92) {
        batsmanRuns = 6;
    }

    // Wide: 5%
    else if (random < 97) {
        extraRuns = 1;
        isLegal = false;
    }

    // No Ball: 3%
    else {
        extraRuns = 1;
        isLegal = false;
    }

    // Total Runs
    const totalRuns = batsmanRuns + extraRuns;

    return {
        batsman_runs: batsmanRuns,
        extra_runs: extraRuns,
        total_runs: totalRuns,
        is_legal: isLegal,
        is_wicket: isWicket,
        wicket_type: wicketType
    };
};

module.exports = {
    generateBall
};
