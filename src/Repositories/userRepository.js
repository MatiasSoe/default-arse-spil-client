const User = require('../Models/userModel');

exports.createUser = async (user) => {
    return await User.create(user);
}

exports.getAllUsers = async () => {
    return await User.find()
}

exports.getUserById = async (id) => {
    return await User.findById(id)
}

exports.updateUser = async (userData, id) => {
    return await User.findByIdAndUpdate(id, {$set: userData}, {returnDocument: 'after', runValidators: true});
}

exports.deleteUser = async (id) => {
    await User.findByIdAndDelete(id)
}

exports.getUserByEmail = async (email) => {
    return await User.findOne({ email: email.toLowerCase()}); 
}

exports.getUserByEmailWithPassword = async (email) => {
    return await User.findOne({ email: email.toLowerCase()}).select('+password') // This will include the password field in the result
}

exports.addCredits = async (userId, amount) => {
    return await User.findByIdAndUpdate(
        userId,
        { $inc: { credits: amount } },
        { returnDocument: 'after' } // Returner det opdaterede dokument
    )
}

exports.spendCredits = async (userId, amount) => {
    return await User.findByIdAndUpdate(
        { _id: userId, credits: { $gte: amount } }, // Find kun bruger med givent id, hvis deres eksisterende credits >= "credit"
        { $inc: { credits: -amount } },
        { returnDocument: 'after' } // Returner det opdaterede dokument
    )
}