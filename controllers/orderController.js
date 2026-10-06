// Placing order using COD method
import orderModel from "../models/orderModel.js"
import userModel from "../models/userModel.js"


const placeOrder = async(req,res)=>{
  try {
    const {userId,items,amount,address} = req.body

    const orderData = {
      userId,
      items,
      address,
      amount,
      paymentMethod:"COD",
      payment:false,
      date:Date.now()
    }
    const newOrder = new orderModel(orderData)
    await newOrder.save()
    
    await userModel.findByIdAndUpdate(userId,{cartData:{}})

    res.json({success:true,message:"Order Placed"})

  } catch (error) {
    console.log(error)
    res.json({success:false,message:error.message})
  }
}

// placing order Using stripe method

const placeOrderStripe = async(req,res)=>{

}

//placing order Using razorpay Method

const placeOrderRazorpay = async(req,res)=>{

}

// All orders Data for admin panel

const allOrders = async(req,res)=>{
  try {
    const orders = await orderModel.find({})
    res.json({success:true,orders})
  } catch (error) {
     console.log(error)
    res.json({success:false,message:error.message})
  }
}

//user Order data for frontend

const userOrders = async(req,res)=>{
  try {
    const {userId} = req.body
    const orders = await orderModel.find({ userId })
    res.json({success:true,orders})
  } catch (error) {
    console.log(error)
    res.json({success:false,message:error.message})
  }
}

//Update order Status From Adminn panel

const updateStatus = async(req,res)=>{
  try {
    const {orderId,status} = req.body

    await orderModel.findByIdAndUpdate(orderId,{status})
    res.json({success:true,message:"Status Updated"})

    
  } catch (error) {
    console.log(error)
    res.json({success:false,message:error.message})
  }
}

export {placeOrder,placeOrderStripe,placeOrderRazorpay,allOrders,userOrders,updateStatus}