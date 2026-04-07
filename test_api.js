

async function test() {
  try {
    const payload = {
      workerType: "loganathan_mason",
      workerLabel: "Loganathan Mason",
      date: "2026-04-07",
      fullDay: 1,
      halfDay: 0,
      perDayWage: 100,
      totalAmount: 100,
      proofImage: "data:image/jpeg;base64,TEST_BASE64_STRING_HERE",
      description: "Test image upload",
      projectId: "default-project"
    };

    console.log("Sending POST Request...");
    const res = await fetch('http://localhost:5000/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    const data = await res.json();
    console.log("POST Response:", data);

    console.log("Fetching /api/data...");
    const getRes = await fetch('http://localhost:5000/api/data');
    const getData = await getRes.json();
    
    // check if it exists
    const record = getData.attendance["2026-04-07"]["loganathan_mason"];
    console.log("Retrieved Record:", record);
  } catch (error) {
    console.error(error);
  }
}

test();
