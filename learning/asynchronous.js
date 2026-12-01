let a = 10;
let b = 10;

let result=a+b;

let resultFromServer = fetch(
"https://jsonplaceholder.typicode.com/posts"
);

console.log(result)
