const chat = document.getElementById("chat");
const form = document.getElementById("chatForm");
const input = document.getElementById("messageInput");

let workflow = null;

let accounts = JSON.parse(localStorage.getItem("accounts")) || [
  "founder@findlabs.org",
  "contact@findlabs.org"
];

const mockEmails = [
  { name: "John", subject: "Pricing", date: "Apr 10", snippet: "Discussed pricing..." },
  { name: "John", subject: "Demo", date: "Apr 8", snippet: "Thanks for demo..." }
];

function msg(text, cls) {
  const d = document.createElement("div");
  d.className = "msg " + cls;
  d.innerHTML = `<div class="bubble">${text}</div>`;
  chat.appendChild(d);
  chat.scrollTop = chat.scrollHeight;
}

function buttons(title, opts) {
  msg(title, "bot");
  opts.forEach(o => {
    const b = document.createElement("button");
    b.innerText = o.label;
    b.onclick = o.onClick;
    chat.appendChild(b);
  });
}

async function sendEmail(to, subject, body) {
  await fetch("/api/send-email", {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({to, subject, body})
  });
}

function start() {
  workflow = {step:"account"};

  const opts = accounts.map(a => ({
    label: a,
    onClick: () => {
      workflow.account = a;
      type();
    }
  }));

  opts.push({
    label: "+ Add",
    onClick: () => {
      workflow.step = "add";
      msg("Enter email", "bot");
    }
  });

  buttons("Select account", opts);
}

function type() {
  workflow.step = "type";
  buttons("New or Follow-up?", [
    {label:"New", onClick: ()=>{workflow.type="new"; workflow.step="name"; msg("Name?", "bot");}},
    {label:"Follow-up", onClick: ()=>{workflow.type="follow"; workflow.step="nameF"; msg("Name?", "bot");}}
  ]);
}

async function ai(prompt) {
  const r = await fetch("/api/chat", {
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({message:prompt})
  });
  return r.json();
}

form.onsubmit = async e => {
  e.preventDefault();
  const t = input.value;
  if(!t) return;
  msg(t,"user");
  input.value="";

  if(!workflow) return;

  if(workflow.step==="add"){
    accounts.push(t);
    localStorage.setItem("accounts", JSON.stringify(accounts));
    workflow.account=t;
    type();
  }

  else if(workflow.step==="name"){
    workflow.name=t;
    workflow.step="email";
    msg("Email?", "bot");
  }

  else if(workflow.step==="email"){
    workflow.email=t;
    workflow.step="content";
    msg("Content?", "bot");
  }

  else if(workflow.step==="content"){
    const p = `Write email to ${workflow.name} about ${t}`;
    const d = await ai(p);
    msg(d.body,"bot");

    const b = document.createElement("button");
    b.innerText="Send";
    b.onclick = async ()=>{
      await sendEmail(workflow.email, d.subject, d.body);
      msg("Sent!", "bot");
    };
    chat.appendChild(b);
  }

  else if(workflow.step==="nameF"){
    const list = mockEmails.filter(e=>e.name.toLowerCase()===t.toLowerCase());
    list.forEach(e=>{
      const b=document.createElement("button");
      b.innerText=e.subject;
      b.onclick=()=>{
        workflow.emailData=e;
        workflow.step="reply";
        msg("What to reply?", "bot");
      };
      chat.appendChild(b);
    });
  }

  else if(workflow.step==="reply"){
    const p = `Follow up on ${workflow.emailData.subject} saying ${t}`;
    const d = await ai(p);
    msg(d.body,"bot");
  }
};

document.querySelectorAll(".task-card").forEach(c=>{
  c.onclick=()=>start();
});