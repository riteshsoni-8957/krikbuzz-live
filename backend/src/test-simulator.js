const { generateBall } = require("./simulator/ballSimulator");

console.log("Cricket Ball Simulator Test");

for (let i = 1; i <= 10; i++) {

    const ball = generateBall();

    console.log(`Ball ${i}:`, ball);
}
