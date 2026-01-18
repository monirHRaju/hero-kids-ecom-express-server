const express = require('express')
const app = express()
require('dotenv').config()
const cors = require('cors')
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const port = process.env.PORT || 5000

//firebase admin sdk initialization
const admin = require("firebase-admin");

// works in localhost
const serviceAccount = require("./firebaseServicekey.json");

// works in vercel deployment
// const decoded = Buffer.from(process.env.FIREBASE_SERVICE_KEY, "base64").toString("utf8");
// const serviceAccount = JSON.parse(decoded);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


//middleware here
app.use(cors())
app.use(express.json())
const verifyFirebaseToken = async (req, res, next) => {
  const authorization = req.headers.authorization

  if(!authorization){
    return res.status(401).send({message: 'unauthorized access'})
  }

  const token = authorization.split(" ")[1]

  try {
    const decoded = await admin.auth().verifyIdToken(token)
    // console.log('inside token', decoded)
    req.token_email = decoded.email;

    next()
  }
  catch {
    return res.status(401).send({message: 'Unauthorized access'})
  }

}


//home api
app.get('/', (req, res) => {
    res.send('ecom server is running')
})

  
const uri = process.env.MONGODB_URI;
// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});
async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    // console.log("Pinged your deployment. You successfully connected to MongoDB!");

    const db = client.db("herokidzdb")
    const productCollection = db.collection("products")
    const usersCollection = db.collection("users")
    
    // user api's here
    app.post('/users', async (req, res) => {
        const newUser = req.body;
        // console.log(newUser)
        const email = req.body.email;
        const query = { email: email }
        const existingUser = await usersCollection.findOne(query);

        if (existingUser) {
            res.send({ message: 'user already exits. do not need to insert again' })
        }
        else {
            const result = await usersCollection.insertOne(newUser);
            res.send(result);
        }
    })
    
    //Courses API here
    //get all courses
    app.get('/products', async (req, res) => {

        const cursor = productCollection.find()
        const result = await cursor.toArray()

        res.send(result)
    })
    

 

    //course related api here
    //create new course
    app.post('/products', async (req, res) => {
      // console.log('headers in the post', req.headers)
        const newCourse = req.body;
        
        const result = await productCollection.insertOne(newCourse);
            res.send(result);
      
       
    })

    //get featured course
    app.get('/featured-products', async (req, res) => {
        // const projectData = {_id: 1, title: 1, duration: 1, category: 1, image: 1, price: 1, isFeatured: 1} 
        const cursor = productCollection.find({isFeatured: true}).limit(8)
        const result = await cursor.toArray()

        res.send(result)
    })

    //get single course
    app.get('/product/:id', async(req, res) => {
      const id = req.params.id
      console.log(id)
      const query = {_id: new ObjectId(id)}
      console.log(query)
      const cursor = productCollection.find(query)
      const result = await cursor.toArray()
      res.send(result)
    })

  } finally {
    // Ensures that the client will close when you finish/error
    
  }
}
run().catch(console.dir);





app.listen(port, () => {
    console.log(`Server is running on port: ${port}`)
})
