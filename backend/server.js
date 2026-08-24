require('dotenv').config();
const express=require('express');
const mongoose=require('mongoose');
const cors=require('cors');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');

const app=express();
app.use(cors());
app.use(express.json());

const User=mongoose.model('User',new mongoose.Schema({
  name:{type:String,required:true,trim:true},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  password:{type:String,required:true}
},{timestamps:true}));

const CommentSchema=new mongoose.Schema({
  user:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  text:{type:String,required:true,trim:true}
},{timestamps:true});

const Post=mongoose.model('Post',new mongoose.Schema({
  title:{type:String,required:true,trim:true},
  content:{type:String,required:true},
  author:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  comments:[CommentSchema]
},{timestamps:true}));

function auth(req,res,next){
  const token=req.headers.authorization?.split(' ')[1];
  if(!token)return res.status(401).json({message:'Authentication required'});
  try{req.user=jwt.verify(token,process.env.JWT_SECRET);next();}
  catch(e){return res.status(401).json({message:'Invalid or expired token'});}
}

app.get('/',(req,res)=>res.json({message:'Blog Platform API is running'}));

app.post('/api/auth/register',async(req,res)=>{
  try{
    const {name,email,password}=req.body;
    if(!name||!email||!password)return res.status(400).json({message:'All fields are required'});
    if(await User.findOne({email}))return res.status(409).json({message:'Email already registered'});
    const hash=await bcrypt.hash(password,10);
    const user=await User.create({name,email,password:hash});
    res.status(201).json({message:'Registration successful',user:{id:user._id,name:user.name,email:user.email}});
  }catch(e){res.status(500).json({message:'Server error'});}
});

app.post('/api/auth/login',async(req,res)=>{
  try{
    const {email,password}=req.body;
    const user=await User.findOne({email});
    if(!user||!(await bcrypt.compare(password,user.password)))return res.status(401).json({message:'Invalid email or password'});
    const token=jwt.sign({id:user._id,name:user.name,email:user.email},process.env.JWT_SECRET,{expiresIn:'7d'});
    res.json({token,user:{id:user._id,name:user.name,email:user.email}});
  }catch(e){res.status(500).json({message:'Server error'});}
});

app.get('/api/posts',async(req,res)=>{
  try{const posts=await Post.find().populate('author','name').populate('comments.user','name').sort({createdAt:-1});res.json(posts);}
  catch(e){res.status(500).json({message:'Server error'});}
});

app.get('/api/posts/:id',async(req,res)=>{
  try{
    const post=await Post.findById(req.params.id).populate('author','name').populate('comments.user','name');
    if(!post)return res.status(404).json({message:'Post not found'});
    res.json(post);
  }catch(e){res.status(500).json({message:'Server error'});}
});

app.post('/api/posts',auth,async(req,res)=>{
  try{
    const {title,content}=req.body;
    if(!title||!content)return res.status(400).json({message:'Title and content are required'});
    const post=await Post.create({title,content,author:req.user.id});
    res.status(201).json(await post.populate('author','name'));
  }catch(e){res.status(500).json({message:'Server error'});}
});

app.put('/api/posts/:id',auth,async(req,res)=>{
  try{
    const post=await Post.findById(req.params.id);
    if(!post)return res.status(404).json({message:'Post not found'});
    if(String(post.author)!==req.user.id)return res.status(403).json({message:'Not allowed'});
    post.title=req.body.title??post.title; post.content=req.body.content??post.content;
    await post.save(); res.json(await post.populate('author','name'));
  }catch(e){res.status(500).json({message:'Server error'});}
});

app.delete('/api/posts/:id',auth,async(req,res)=>{
  try{
    const post=await Post.findById(req.params.id);
    if(!post)return res.status(404).json({message:'Post not found'});
    if(String(post.author)!==req.user.id)return res.status(403).json({message:'Not allowed'});
    await post.deleteOne();res.json({message:'Post deleted'});
  }catch(e){res.status(500).json({message:'Server error'});}
});

app.post('/api/posts/:id/comments',auth,async(req,res)=>{
  try{
    const {text}=req.body;if(!text?.trim())return res.status(400).json({message:'Comment cannot be empty'});
    const post=await Post.findById(req.params.id);
    if(!post)return res.status(404).json({message:'Post not found'});
    post.comments.push({user:req.user.id,text:text.trim()});await post.save();
    await post.populate('comments.user','name');res.status(201).json(post.comments.at(-1));
  }catch(e){res.status(500).json({message:'Server error'});}
});

app.delete('/api/posts/:postId/comments/:commentId',auth,async(req,res)=>{
  try{
    const post=await Post.findById(req.params.postId);if(!post)return res.status(404).json({message:'Post not found'});
    const comment=post.comments.id(req.params.commentId);if(!comment)return res.status(404).json({message:'Comment not found'});
    if(String(comment.user)!==req.user.id)return res.status(403).json({message:'Not allowed'});
    comment.deleteOne();await post.save();res.json({message:'Comment deleted'});
  }catch(e){res.status(500).json({message:'Server error'});}
});

const PORT=process.env.PORT||5000;
mongoose.connect(process.env.MONGO_URI)
.then(()=>app.listen(PORT,()=>console.log(`API running on ${PORT}`)))
.catch(err=>{console.error('MongoDB connection failed:',err.message);process.exit(1);});
